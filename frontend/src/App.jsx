import React, { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Award, Camera, CheckCircle2, Clock3, FileText, MapPin, Navigation, Plus, Sparkles, X } from 'lucide-react';
import { BrandMark } from './Brand';
import { statusGroup } from './reportStatus';
import WorkspaceHeader from './WorkspaceHeader';

const StatusChart=lazy(()=>import('./StatusChart'));
const ReportMap=lazy(()=>import('./ReportMap'));
const TextileReuse=lazy(()=>import('./TextileReuse'));
const statusClass = status => statusGroup(status).toLowerCase().replaceAll(' ','-');
const formatDate = value => value ? new Date(value).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'}) : 'Date unavailable';
const message = error => error.response?.data?.error || 'Something went wrong. Please try again.';

function Brand() {
  return <div className="brand"><BrandMark size={40}/><span>EcoNexus</span></div>;
}

function Login() {
  const navigate=useNavigate();
  return <main className="login-page">
    <section className="login-card">
      <Brand/>
      <p className="login-tagline">Connecting Communities. Creating a Greener Tomorrow.</p>
      <div className="login-divider"/>
      <h1>Sign in</h1>
      <p className="muted">Sign-in is unavailable in this version. You can explore the local workspace.</p>
      <button className="button primary" onClick={()=>navigate('/dashboard')}>Open local workspace</button>
    </section>
  </main>;
}

function Status({value}) {
  return <span className={'status '+statusClass(value)}>{value}</span>;
}

function Summary({reports,points}) {
  const counts=Object.fromEntries(['Pending','In Progress','Resolved','Rejected'].map(name=>[name,reports.filter(r=>statusGroup(r.status)===name).length]));
  const items=[
    [FileText,'Total reports',reports.length,'neutral'],
    [Clock3,'Pending',counts.Pending,'pending'],
    [MapPin,'In Progress',counts['In Progress'],'progress'],
    [CheckCircle2,'Resolved',counts.Resolved,'resolved'],
    [Award,'Points earned',points,'points']
  ];
  return <section aria-labelledby="summary-title">
    <h2 id="summary-title">Your summary</h2>
    <div className="summary-grid">{items.map(([Icon,label,value,tone])=>
      <div className={'summary-card '+tone} key={label}>
        <Icon size={21} aria-hidden="true"/><span className="summary-value">{value}</span><span className="summary-label">{label}</span>
      </div>)}</div>
  </section>;
}

function ReportForm({categories,onSubmitted}) {
  const [form,setForm]=useState({title:'',category:'',description:'',location:''});
  const [photo,setPhoto]=useState(null),[position,setPosition]=useState(null);
  const [busy,setBusy]=useState(false),[analyzing,setAnalyzing]=useState(false);
  const [error,setError]=useState(''),[aiMessage,setAiMessage]=useState(''),[suggestion,setSuggestion]=useState(null),[applied,setApplied]=useState(null);
  const [fileKey,setFileKey]=useState(0);
  const change=e=>setForm(previous=>({...previous,[e.target.name]:e.target.value}));
  function gps() {
    if(!navigator.geolocation) { setError('Location is unavailable. Enter an address or select a map point.'); return; }
    setError('');
    navigator.geolocation.getCurrentPosition(
      point=>setPosition([point.coords.latitude,point.coords.longitude]),
      ()=>setError('Location is unavailable. Enter an address or select a map point.')
    );
  }
  async function analyze() {
    if(!photo) return;
    setAnalyzing(true);setAiMessage('');setSuggestion(null);
    const body=new FormData();body.append('image',photo);body.append('description',form.description);
    try {
      const {data}=await axios.post('/api/reports/analyze',body);
      if(data.unclear) setAiMessage('Image unclear. Continue with manual entry.');
      else setSuggestion(data);
    } catch { setAiMessage('AI suggestions are unavailable. Continue with manual entry.'); }
    finally { setAnalyzing(false); }
  }
  async function submit(e) {
    e.preventDefault();setError('');setBusy(true);
    const body=new FormData();
    Object.entries(form).forEach(([key,value])=>body.append(key,value));
    if(photo) body.append('images',photo);
    if(applied) body.append('aiAnalysis',JSON.stringify(applied));
    if(position) { body.append('lat',position[0]);body.append('lng',position[1]); }
    try {
      await axios.post('/api/reports',body);
      setForm({title:'',category:'',description:'',location:''});
      setPhoto(null);setPosition(null);setSuggestion(null);setApplied(null);setAiMessage('');setFileKey(k=>k+1);
      await onSubmitted();
    } catch(err) { setError(message(err)); }
    finally { setBusy(false); }
  }
  return <section className="panel" aria-labelledby="report-title">
    <h2 id="report-title">Report an issue</h2>
    <form onSubmit={submit} className="report-form">
      <div className="form-grid">
        <label>Issue title<input name="title" value={form.title} onChange={change} required placeholder="e.g. Blocked drain"/></label>
        <label>Category<select name="category" value={form.category} onChange={change} required>
          <option value="">Select a category</option>{categories.map(c=><option key={c}>{c}</option>)}
        </select></label>
      </div>
      <label>Description<textarea name="description" value={form.description} onChange={change} required rows={3} placeholder="Describe the issue"/></label>
      <label className="photo-field"><span><Camera size={18}/> Photo</span>
        <input key={fileKey} type="file" accept="image/jpeg,image/png,image/webp" capture="environment"
          onChange={e=>{setPhoto(e.target.files?.[0]||null);setSuggestion(null);setApplied(null);setAiMessage('');}}/>
        <small>JPEG, PNG or WebP, up to 5 MB.</small>
      </label>
      <div>
        <button type="button" className="button secondary" disabled={!photo||analyzing||busy} onClick={analyze}>
          <Sparkles size={17}/>{analyzing?'Analyzing…':'AI suggestion'}
        </button>
        {aiMessage&&<p className="muted" role="status">{aiMessage}</p>}
        {suggestion&&<div className="suggestion">
          <strong>Suggested category: {suggestion.category}</strong>
          <p>{suggestion.description}</p>
          <button type="button" className="button secondary" onClick={()=>{setForm(f=>({...f,category:suggestion.category,description:suggestion.description,title:suggestion.title||f.title}));setApplied(suggestion);setSuggestion(null);}}>Apply suggestion</button>
        </div>}
      </div>
      <label>Location address or landmark<input name="location" value={form.location} onChange={change} required placeholder="Street or landmark"/></label>
      <div className="map-actions">
        <button type="button" className="button secondary" onClick={gps}><Navigation size={17}/>Use GPS</button>
        {position&&<span className="muted">Map point selected</span>}
      </div>
      <p className="muted">Select a point on the map, or enter a location above.</p>
      <Suspense fallback={<div className="map skeleton" role="status">Loading map…</div>}>
        <ReportMap position={position} onPick={setPosition}/>
      </Suspense>
      {error&&<p className="error" role="alert">{error}</p>}
      <button className="button primary submit" disabled={busy||analyzing}><Plus size={18}/>{busy?'Submitting…':'Submit report'}</button>
    </form>
  </section>;
}

function MyReports({reports}) {
  return <section className="panel" aria-labelledby="reports-title">
    <h2 id="reports-title">My reports</h2>
    {!reports.length ? <div className="empty-state">No reports yet</div> :
      <div className="report-list">{reports.map(report=><article className="report-card" key={report._id}>
        {report.images?.[0]&&<img className="thumbnail" src={report.images[0]} alt="Issue photograph"/>}
        <div className="report-content">
          <div className="report-heading"><h3>{report.title}</h3><Status value={report.status}/></div>
          <p className="muted">{report.category} · {formatDate(report.createdAt)}</p>
          <p className="location"><MapPin size={15}/>{report.location}</p>
          {report.status==='Resolved'&&report.resolution?.photos?.length>0&&<div className="resolution">
            <span>Resolution photo</span><img src={report.resolution.photos[0]} alt="Resolution photograph"/>
          </div>}
          <details><summary>Report details</summary><p>{report.description}</p>
            <p className="muted">Report ID: {report._id}</p>
            {(report.history||[]).map((entry,i)=><p className="muted" key={i}>{entry.status} · {formatDate(entry.at)}</p>)}
          </details>
        </div>
      </article>)}</div>}
  </section>;
}

function Rewards({user}) {
  return <section className="panel" aria-labelledby="rewards-title">
    <h2 id="rewards-title">Rewards</h2>
    <p className="reward-points"><Award size={20}/>{user?.points||0} points</p>
    {user?.badges?.length ? <div className="badges">{user.badges.map(b=><span key={b}>{b}</span>)}</div> : <p className="muted">No badges yet.</p>}
    <details className="reward-help"><summary>How rewards work</summary>
      <p className="muted">The current workspace credits points when a report moves to Assigned, In Progress or Resolved. Challenge points follow evidence approval. Separate reward verification and daily limits are not available.</p>
    </details>
  </section>;
}

function Dashboard() {
  const [data,setData]=useState(null),[error,setError]=useState(''),[toast,setToast]=useState('');
  const refresh=useCallback(async()=>{
    try { const response=await axios.get('/api/workspace');setData(response.data);setError(''); }
    catch(err) { setError(message(err)); }
  },[]);
  useEffect(()=>{refresh();},[refresh]);
  useEffect(()=>{if(!toast)return;const timer=setTimeout(()=>setToast(''),3500);return()=>clearTimeout(timer);},[toast]);
  const user=data?.users.find(u=>u._id===data.profileId);
  const reports=useMemo(()=>data?data.reports.filter(r=>r.reporter===data.profileId):[],[data]);
  async function submitted() { await refresh();setToast('Report submitted.'); }
  return <div className="app">
    <WorkspaceHeader name={user?.name||'Workspace'}/>
    <main className="dashboard">
      <h1>Dashboard</h1>
      {error ? <section className="panel"><p className="error" role="alert">{error}</p><button className="button secondary" onClick={refresh}>Retry</button></section>
        : !data ? <div className="panel skeleton" role="status">Loading workspace…</div>
        : !user ? <section className="panel"><p className="error">No workspace profile is configured.</p></section>
        : <>
          <Summary reports={reports} points={user.points||0}/>
          <Suspense fallback={<div className="panel skeleton" role="status">Loading report status…</div>}>
            <StatusChart reports={reports}/>
          </Suspense>
          <ReportForm categories={data.categories} onSubmitted={submitted}/>
          <MyReports reports={reports}/>
          <Rewards user={user}/>
        </>}
    </main>
    {toast&&<div className="toast" role="status">{toast}<button aria-label="Dismiss" onClick={()=>setToast('')}><X size={16}/></button></div>}
  </div>;
}

export default function App() {
  return <Routes>
    <Route path="/login" element={<Login/>}/>
    <Route path="/dashboard" element={<Dashboard/>}/>
    <Route path="/textiles" element={<Suspense fallback={<main className="dashboard"><div className="panel skeleton" role="status">Loading Textile Reuse…</div></main>}><TextileReuse/></Suspense>}/>
    <Route path="*" element={<Navigate to="/login" replace/>}/>
  </Routes>;
}
