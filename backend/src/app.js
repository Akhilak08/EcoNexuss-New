import 'dotenv/config';
import express from 'express';
import multer from 'multer';
import * as db from './data.js';
import { categories, statuses } from './seed.js';
import { analyze, normalizeAnalysis } from './ai.js';
import { uploadDir, storeImage, storeImages } from './images.js';
import { createTextileRouter } from './textiles.js';

export const app = express();
const images = multer({ storage:multer.memoryStorage(), limits: { fileSize: 5*1024*1024, files: 4 }, fileFilter: (_req, file, done) => done(null, ['image/jpeg','image/png','image/webp'].includes(file.mimetype)) });
const memory = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5*1024*1024, files: 1 } });
app.use(express.json());
app.use('/uploads', express.static(uploadDir));
app.get('/api/health', async (_req,res) => {
  try { await db.ping(); res.json({status:'ok'}); }
  catch { res.status(503).json({status:'unavailable'}); }
});
function fail(message, status=400) { throw Object.assign(new Error(message), { status }); }
async function requireRecord(collection, id) { const item = await db.get(collection,id); if (!item) fail('Record not found.',404); return item; }
function profileId() { return db.dataMode()==='local' ? 'alex' : (process.env.DEMO_PROFILE_ID || null); }
async function workspaceProfile() {
  const id = profileId();
  const profile = id && await db.get('users',id);
  if (!profile) fail('No workspace profile is configured for this demonstration.',409);
  return profile;
}
app.use('/api/textiles',createTextileRouter({workspaceProfile}));
async function reward(user, source, points, description) {
  if ((await db.all('rewards')).some(r => r.source === source)) return;
  await db.add('rewards', { user, source, points, description });
  const person = await requireRecord('users',user);
  const total = (person.points || 0)+points;
  const badges = new Set(person.badges || []);
  badges.add('Eco Beginner');
  if (total >= 100) badges.add('Green Guardian');
  if (total >= 250) badges.add('CleanBlock Hero');
  if (total >= 500) badges.add('Community Leader');
  if (/recycl/i.test(description)) badges.add('Recycling Champion');
  await db.update('users',user,{ points:total, badges:[...badges] });
}
app.get('/api/workspace', async (_req,res) => {
  const [users,reports,challenges,participations,rewards,notifications,posts,messages] = await Promise.all(['users','reports','challenges','participations','rewards','notifications','posts','messages'].map(db.all));
  reports.sort((a,b) => new Date(b.createdAt)-new Date(a.createdAt));
  res.json({ dataMode:db.dataMode(), profileId:profileId(), users,reports,challenges,participations,rewards,notifications,messages,posts: posts.filter(p=>!p.hidden), categories,statuses });
});
app.post('/api/reports/analyze', memory.single('image'), async (req,res) => res.json(await analyze(req.file,req.body.description)));
app.post('/api/reports', images.array('images',4), async (req,res) => {
  const { title,description,category,location,lat,lng,severity,department } = req.body;
  if (!title?.trim() || !description?.trim() || !location?.trim() || !categories.includes(category)) fail('Complete the title, description, category and location.');
  if ((lat || lng) && (!lat || !lng || !Number.isFinite(Number(lat)) || !Number.isFinite(Number(lng)) || Math.abs(Number(lat))>90 || Math.abs(Number(lng))>180)) fail('Enter valid coordinates.');
  const profile = await workspaceProfile();
  let aiAnalysis;
  if (req.body.aiAnalysis) {
    try { aiAnalysis = normalizeAnalysis(JSON.parse(req.body.aiAnalysis)); }
    catch { fail('The AI suggestion could not be saved. Submit without it or analyze again.'); }
  }
  const now = new Date().toISOString();
  const report = await db.add('reports', { title:title.trim(), description:description.trim(), category, location:location.trim(), ...(lat && lng ? {lat:Number(lat),lng:Number(lng)} : {}), ...(['Low','Medium','High','Critical'].includes(severity)?{severity}:{}), ...(department?{department}:{}), ...(aiAnalysis?{aiAnalysis}:{}), images:await storeImages(req.files), status:'Pending', reporter:profile._id, history:[{status:'Submitted',at:now,remark:'Report submitted'},{status:'Pending',at:now,remark:'Awaiting assignment'}] });
  res.status(201).json(report);
});
async function changeReportStatus(report, {status,department,remark,assignedTeam,resolution}) {
  if (!statuses.includes(status)) fail('Choose a valid status.');
  const updated = await db.update('reports',report._id,{ status, department:department || report.department, assignedTeam:assignedTeam || report.assignedTeam, ...(resolution?{resolution}:{}), history:[...(report.history || []),{status,remark:remark || '',at:new Date().toISOString()}] });
  if (['Assigned','In Progress','Resolved'].includes(status)) await reward(report.reporter,'report-'+report._id,10,'Verified civic report');
  await db.add('notifications',{ user:report.reporter, message:report._id+' is now '+status+'.', read:false });
  return updated;
}
app.patch('/api/reports/:id/status', async (req,res) => {
  const report = await requireRecord('reports',req.params.id);
  res.json(await changeReportStatus(report,req.body));
});
app.post('/api/reports/:id/resolution', images.array('photos',4), async (req,res) => {
  const report = await requireRecord('reports',req.params.id);
  const {remark,wasteRecoveredKg,impactFactor,factorSource,assignedTeam,department} = req.body;
  if (!req.files?.length) fail('Attach at least one resolution photograph.');
  const resolution = { notes:remark || '', recordedAt:new Date().toISOString() };
  if (wasteRecoveredKg !== undefined && wasteRecoveredKg !== '') {
    if (!Number.isFinite(Number(wasteRecoveredKg)) || Number(wasteRecoveredKg)<0) fail('Enter a non-negative waste weight in kilograms.');
    resolution.wasteRecoveredKg = Number(wasteRecoveredKg);
  }
  if (impactFactor || factorSource) {
    if (resolution.wasteRecoveredKg === undefined || !factorSource?.trim() || !Number.isFinite(Number(impactFactor)) || Number(impactFactor)<=0) fail('Provide a waste weight, positive impact factor and its source.');
    resolution.impactFactor = Number(impactFactor);
    resolution.factorSource = factorSource.trim();
  }
  resolution.photos=await storeImages(req.files);
  res.json(await changeReportStatus(report,{status:'Resolved',remark,resolution,assignedTeam,department}));
});
app.post('/api/challenges', async (req,res) => {
  const {name,description,category,start,end,points,difficulty,instructions} = req.body;
  if (!name || !description || !start || !end || !Number.isFinite(Number(points)) || Number(points)<1) fail('Complete the challenge details.');
  res.status(201).json(await db.add('challenges',{name,description,category,start,end,points:Number(points),difficulty,instructions}));
});
app.patch('/api/challenges/:id', async (req,res) => {
  await requireRecord('challenges',req.params.id);
  const {name,description,category,start,end,points,difficulty,instructions} = req.body;
  if (!name || !description || !start || !end || !Number.isFinite(Number(points)) || Number(points)<1) fail('Complete the challenge details.');
  res.json(await db.update('challenges',req.params.id,{name,description,category,start,end,points:Number(points),difficulty,instructions}));
});
app.patch('/api/users/:id', async (req,res) => {
  await requireRecord('users',req.params.id);
  const {name,neighbourhood,city,badges} = req.body;
  if (!name || !neighbourhood || !city || !Array.isArray(badges)) fail('Complete the member details.');
  res.json(await db.update('users',req.params.id,{name,neighbourhood,city,badges}));
});
app.post('/api/challenges/:id/join', async (req,res) => {
  await requireRecord('challenges',req.params.id);
  const profile = await workspaceProfile();
  const existing = (await db.all('participations')).find(p=>p.user===profile._id && p.challenge===req.params.id);
  res.json(existing || await db.add('participations',{user:profile._id,challenge:req.params.id,status:'Joined'}));
});
app.post('/api/challenges/:id/complete', images.single('evidence'), async (req,res) => {
  const profile = await workspaceProfile();
  const participation = (await db.all('participations')).find(p=>p.user===profile._id && p.challenge===req.params.id);
  if (!participation || participation.status !== 'Joined' || !req.file) fail('Join the challenge and attach a photo first.');
  res.json(await db.update('participations',participation._id,{status:'Awaiting review',evidence:await storeImage(req.file)}));
});
app.patch('/api/participations/:id/verify', async (req,res) => {
  const p = await requireRecord('participations',req.params.id);
  if (p.status !== 'Awaiting review') fail('Evidence is not awaiting review.');
  const challenge = await requireRecord('challenges',p.challenge);
  const approved = req.body.approved === true;
  if (approved) await reward(p.user,'challenge-'+p._id,challenge.points,challenge.name);
  res.json(await db.update('participations',p._id,{status:approved?'Completed':'Joined'}));
});
app.post('/api/community', images.single('photo'), async (req,res) => {
  const value = req.body.text?.trim();
  if (!value || value.length>1000) fail('Enter a tip of up to 1,000 characters.');
  const profile = await workspaceProfile();
  res.status(201).json(await db.add('posts',{author:profile.name,authorId:profile._id,text:value,images:req.file?[await storeImage(req.file)]:[],likes:[],comments:[],hidden:false}));
});
app.patch('/api/community/:id/like', async (req,res) => {
  const profile = await workspaceProfile();
  const post = await requireRecord('posts',req.params.id);
  const likes = post.likes || [];
  res.json(await db.update('posts',post._id,{likes:likes.includes(profile._id)?likes.filter(id=>id!==profile._id):[...likes,profile._id]}));
});
app.post('/api/community/:id/comments', async (req,res) => {
  const profile = await workspaceProfile();
  const post = await requireRecord('posts',req.params.id);
  const text = req.body.text?.trim();
  if (!text || text.length>1000) fail('Enter a comment of up to 1,000 characters.');
  const comment = {authorId:profile._id,author:profile.name,text,createdAt:new Date().toISOString()};
  res.status(201).json(await db.update('posts',post._id,{comments:[...(post.comments || []),comment]}));
});
app.post('/api/contact', async (req,res) => {
  const text = req.body.text?.trim();
  if (!text || text.length>2000) fail('Enter a message of up to 2,000 characters.');
  res.status(201).json(await db.add('messages',{text}));
});
app.patch('/api/community/:id/hide', async (req,res) => res.json(await db.update('posts',req.params.id,{hidden:true})));
app.patch('/api/notifications/read', async (_req,res) => {
  const profile = await workspaceProfile();
  for (const n of await db.all('notifications')) if (n.user===profile._id) await db.update('notifications',n._id,{read:true});
  res.json({ok:true});
});
app.use((error,_req,res,_next) => {
  console.error(error.message);
  res.status(error.status || (error instanceof multer.MulterError ? 400 : 500)).json({error:error.message || 'Something went wrong.'});
});
