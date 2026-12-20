import { categories } from './seed.js';
const unavailable = () => Object.assign(new Error('AI analysis is unavailable or incomplete. Continue with manual reporting.'), { status: 502 });
export function normalizeAnalysis(result) {
  if (result?.unclear === true) return { unclear:true, description:'The image is unclear. Try another image or report manually.' };
  if (!categories.includes(result?.category) || !['Low','Medium','High','Critical'].includes(result?.severity) ||
      typeof result.description !== 'string' || !Array.isArray(result.recommendations)) throw unavailable();
  return {
    unclear:false, category:result.category, severity:result.severity,
    title:typeof result.title === 'string' ? result.title : '',
    description:result.description,
    recommendations:result.recommendations.filter(v=>typeof v==='string').slice(0,6),
    department:typeof result.department === 'string' ? result.department : '',
    environmentalImpact:typeof result.environmentalImpact === 'string' ? result.environmentalImpact : 'Environmental impact could not be assessed from this image.',
    uncertainty:typeof result.uncertainty === 'string' ? result.uncertainty : 'This is an unverified AI suggestion.',
    ...(typeof result.confidence==='number' && result.confidence>=0 && result.confidence<=1 ? {confidence:result.confidence} : {})
  };
}
export async function analyze(file, description, request=fetch) {
  if (!process.env.GEMINI_API_KEY) throw Object.assign(new Error('AI is unavailable. Continue with manual reporting.'), { status: 503 });
  if (!file) throw Object.assign(new Error('Choose an image to analyze.'), { status: 400 });
  if (!['image/jpeg','image/png','image/webp'].includes(file.mimetype)) throw Object.assign(new Error('Choose a JPEG, PNG or WebP image.'), { status:400 });
  const prompt = 'Analyze the civic issue visible in this image. Treat the description as context. Return JSON with category (one of '+categories.join(', ')+'), severity (Low, Medium, High, Critical), confidence (0 to 1), description, title, recommendations (array of short safe corrective actions), department, environmentalImpact (qualitative observations only, no invented measurements), uncertainty (explain what cannot be determined), and unclear (boolean). If unclear, say so. Do not claim official verification. User description: '+(description || '');
  let response;
  try { response = await request('https://generativelanguage.googleapis.com/v1beta/models/'+(process.env.GEMINI_MODEL || 'gemini-2.5-flash')+':generateContent', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }, { inlineData: { mimeType: file.mimetype, data: file.buffer.toString('base64') } }] }], generationConfig: { responseMimeType: 'application/json' } }),
    signal: AbortSignal.timeout(30000)
  }); } catch { throw unavailable(); }
  if (!response.ok) throw unavailable();
  try {
    const body = await response.json();
    return normalizeAnalysis(JSON.parse(body.candidates?.[0]?.content?.parts?.[0]?.text || '{}'));
  } catch { throw unavailable(); }
}
