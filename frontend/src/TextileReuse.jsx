import React, { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { ArrowRight, MapPin, Navigation, Plus, Shirt } from 'lucide-react';
import WorkspaceHeader from './WorkspaceHeader';
import './textiles.css';

const ReportMap=lazy(()=>import('./ReportMap'));
const TextileChart=lazy(()=>import('./TextileChart'));
const labels={collected:'Items collected',wearable:'Wearable items',redistributed:'Items redistributed',
  recycling:'Items sent for recycling',repaired:'Items recovered by repair',completed:'Completed donations'};
const errorText=err=>err.response?.data?.error||'Something went wrong. Please try again.';

function SelectField({label,value,onChange,options,placeholder='Select an option'}) {
  return <label>{label}<select required value={value} onChange={e=>onChange(e.target.value)}>
    <option value="">{placeholder}</option>{options.map(o=><option key={o} value={o}>{o}</option>)}
  </select></label>;
}

function DonationForm({data,onSave}) {
  const [form,setForm]=useState({category:'',size:'',quantity:'',condition:'',location:''});
  const [position,setPosition]=useState(null),[photo,setPhoto]=useState(null),[fileKey,setFileKey]=useState(0);
  const [error,setError]=useState(''),[busy,setBusy]=useState(false);
  const change=(key,value)=>setForm(f=>({...f,[key]:value}));
  function gps() {
    if(!navigator.geolocation) {setError('Location is unavailable. Enter an address or select a map point.');return;}
    navigator.geolocation.getCurrentPosition(p=>{setPosition([p.coords.latitude,p.coords.longitude]);setError('');},
      ()=>setError('Location is unavailable. Enter an address or select a map point.'));
  }
  async function submit(e) {
    e.preventDefault();setError('');setBusy(true);
    const body=new FormData();
    Object.entries(form).forEach(([k,v])=>body.append(k,v));
    if(photo) body.append('photo',photo);
    if(position) {body.append('lat',position[0]);body.append('lng',position[1]);}
    try {
      await axios.post('/api/textiles',body);
      setForm({category:'',size:'',quantity:'',condition:'',location:''});
      setPosition(null);setPhoto(null);setFileKey(k=>k+1);
      await onSave('Donation submitted.');
    } catch(err) {setError(errorText(err));}
    finally {setBusy(false);}
  }
  return <section className="panel textile-panel" id="donate"><h2>Submit a donation</h2>
    <form className="report-form" onSubmit={submit}>
      <div className="form-grid">
        <SelectField label="Clothing category" value={form.category} onChange={v=>change('category',v)} options={data.categories}/>
        <SelectField label="Size" value={form.size} onChange={v=>change('size',v)} options={data.sizes}/>
        <label>Quantity (items)<input type="number" min="1" max="10000" step="1" required value={form.quantity} onChange={e=>change('quantity',e.target.value)}/></label>
        <SelectField label="Approximate condition" value={form.condition} onChange={v=>change('condition',v)} options={data.conditions}/>
      </div>
      <label>Photo (optional)<input key={fileKey} type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setPhoto(e.target.files?.[0]||null)}/><small>JPEG, PNG or WebP, up to 5 MB.</small></label>
      <label>Pickup address or landmark<input required={!position} value={form.location} onChange={e=>change('location',e.target.value)} placeholder="Street or landmark"/></label>
      <div className="map-actions"><button type="button" className="button secondary" onClick={gps}><Navigation size={16}/>Use GPS</button>
        {position&&<span className="muted">Map point selected</span>}</div>
      <Suspense fallback={<div className="map skeleton" role="status">Loading map…</div>}><ReportMap position={position} onPick={setPosition}/></Suspense>
      <p className="muted">Select a map point or enter a pickup address above.</p>
      {error&&<p className="error" role="alert">{error}</p>}
      <button className="button primary submit" disabled={busy}><Plus size={17}/>{busy?'Submitting…':'Submit donation'}</button>
    </form>
  </section>;
}

function Workflow({donation:d,data,onSave}) {
  const [note,setNote]=useState(''),[classification,setClassification]=useState(d.suggestedClassification||d.classification||'');
  const [requestId,setRequestId]=useState(''),[outputs,setOutputs]=useState([]),[inspected,setInspected]=useState(false);
  const [error,setError]=useState(''),[busy,setBusy]=useState(false);
  const matches=data.requests.filter(r=>r.category===d.category&&r.size===d.size&&r.available>=d.quantity);
  const orgName=id=>data.organizations.find(o=>o._id===id)?.name||'Organization';
  async function act(action,fields={}) {
    setBusy(true);setError('');
    try {await axios.patch('/api/textiles/'+d._id+'/workflow',{action,...fields});await onSave('Workflow updated.');}
    catch(err) {setError(errorText(err));} finally {setBusy(false);}
  }
  return <div className="workflow">
    {d.status==='Submitted'&&<form onSubmit={e=>{e.preventDefault();act('schedule',{note});}}>
      <label>Collection details<input required value={note} onChange={e=>setNote(e.target.value)} placeholder="Pickup date or arrangement"/></label>
      <button className="button secondary" disabled={busy}>Schedule collection</button>
    </form>}
    {d.status==='Collection scheduled'&&<button className="button secondary" disabled={busy} onClick={()=>act('collect')}>Mark collected</button>}
    {d.status==='Collected'&&<button className="button secondary" disabled={busy} onClick={()=>act('quality-check')}>Record quality check</button>}
    {d.status==='Quality checked'&&<form onSubmit={e=>{e.preventDefault();act('classify',{classification,note});}}>
      <p className="muted">Condition-based suggestion · {d.suggestedClassification||'Unavailable'}. Review before saving.</p>
      <SelectField label="Reviewed classification" value={classification} onChange={setClassification} options={data.classes}/>
      <label>Review note (optional)<input value={note} onChange={e=>setNote(e.target.value)}/></label>
      <button className="button secondary" disabled={busy}>Save classification</button>
    </form>}
    {d.status==='Classified'&&<form onSubmit={e=>{
      e.preventDefault();
      const route={Wearable:'redistribution',Repairable:'repair',Damaged:'recycling'}[d.classification];
      act('route',{route,requestId,outputs});
    }}>
      <p className="muted">Route · {d.classification==='Wearable'?'Redistribution':d.classification==='Repairable'?'Repair':'Recycling or upcycling'}</p>
      {d.classification==='Wearable'&&(matches.length?<label>Matching request<select required value={requestId} onChange={e=>setRequestId(e.target.value)}>
        <option value="">Select a request</option>{matches.map(r=><option key={r._id} value={r._id}>{orgName(r.organizationId)} · {r.available} available</option>)}
      </select></label>:<p className="muted">No matching reviewed request has enough available quantity.</p>)}
      {d.classification==='Damaged'&&<fieldset><legend>Possible outputs</legend>{data.outputs.map(o=><label className="check-label" key={o}>
        <input type="checkbox" checked={outputs.includes(o)} onChange={e=>setOutputs(v=>e.target.checked?[...v,o]:v.filter(x=>x!==o))}/>{o}
      </label>)}</fieldset>}
      <button className="button secondary" disabled={busy||(d.classification==='Wearable'&&!requestId)||(d.classification==='Damaged'&&!outputs.length)}>Start route</button>
    </form>}
    {d.status==='Routing initiated'&&d.route==='repair'&&<form onSubmit={e=>{e.preventDefault();act('repair-complete',{wearable:inspected,note});}}>
      <label>Inspection note<input required value={note} onChange={e=>setNote(e.target.value)}/></label>
      <label className="check-label"><input type="checkbox" required checked={inspected} onChange={e=>setInspected(e.target.checked)}/>Repaired items passed inspection</label>
      <button className="button secondary" disabled={busy}>Return to reuse</button>
    </form>}
    {d.status==='Routing initiated'&&d.route!=='repair'&&<button className="button secondary" disabled={busy} onClick={()=>act('complete')}>Mark completed</button>}
    {d.requestId&&<p className="muted">Recipient · {orgName(data.requests.find(r=>r._id===d.requestId)?.organizationId)}</p>}
    {!!d.outputs?.length&&<p className="muted">Possible outputs · {d.outputs.join(', ')}</p>}
    {error&&<p className="error" role="alert">{error}</p>}
  </div>;
}

function DonationCard({donation:d,data,onSave}) {
  const reached=new Set((d.history||[]).map(h=>h.status));
  return <article className="donation-card">
    <div className="donation-heading"><div><h3>{d.category} · {d.size}</h3><p className="muted">{d.quantity} items · {d.condition}</p></div>
      <span className="textile-status">{d.status}</span></div>
    <p className="location"><MapPin size={15}/>{d.location}</p>
    <p className="tracking-id">Tracking ID · {d._id}</p>
    {d.photos?.[0]&&<img className="textile-photo" src={d.photos[0]} alt="Donated textiles"/>}
    {d.classification&&<p className="muted">Classification · {d.classification}</p>}
    <ol className="timeline">{data.statuses.map((s,i)=><li key={s} className={s===d.status?'current':reached.has(s)?'reached':''}>
      <span>{i+1}</span>{s}</li>)}</ol>
    <details><summary>Workspace workflow</summary><Workflow key={d.status+String(d.route)} donation={d} data={data} onSave={onSave}/></details>
  </article>;
}

function OrganizationReview({org,onSave}) {
  const [note,setNote]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  async function submit(e) {
    e.preventDefault();setBusy(true);setError('');
    try {await axios.patch('/api/textiles/organizations/'+org._id+'/review',{note});await onSave('Review recorded.');}
    catch(err) {setError(errorText(err));} finally {setBusy(false);}
  }
  return <form className="inline-form" onSubmit={submit}><label>Review reference<input required value={note} onChange={e=>setNote(e.target.value)} placeholder="Review record or reference"/></label>
    <button className="button secondary" disabled={busy}>Record review</button>{error&&<p className="error" role="alert">{error}</p>}</form>;
}

function RecipientRegistry({data,onSave}) {
  const [orgName,setOrgName]=useState(''),[type,setType]=useState(''),[orgId,setOrgId]=useState('');
  const [category,setCategory]=useState(''),[size,setSize]=useState(''),[quantity,setQuantity]=useState('');
  const [error,setError]=useState(''),[busy,setBusy]=useState(false);
  async function saveOrg(e) {
    e.preventDefault();setError('');setBusy(true);
    try {await axios.post('/api/textiles/organizations',{name:orgName,type});setOrgName('');setType('');await onSave('Organization added for review.');}
    catch(err) {setError(errorText(err));} finally {setBusy(false);}
  }
  async function saveRequest(e) {
    e.preventDefault();setError('');setBusy(true);
    try {await axios.post('/api/textiles/requests',{organizationId:orgId,category,size,quantity});setCategory('');setSize('');setQuantity('');await onSave('Request added.');}
    catch(err) {setError(errorText(err));} finally {setBusy(false);}
  }
  const reviewed=data.organizations.filter(o=>o.reviewStatus==='Reviewed');
  return <section className="panel textile-panel"><h2>Recipient requests</h2>
    {data.organizations.length?data.organizations.map(o=><div className="registry-row" key={o._id}>
      <strong>{o.name}</strong><p className="muted">{o.type} · {o.reviewStatus}</p>
      {o.reviewStatus==='Pending review'&&!data.sample&&<OrganizationReview org={o} onSave={onSave}/>}
    </div>):<p className="muted">No recipient organizations recorded.</p>}
    {data.requests.map(r=><div className="registry-row" key={r._id}><strong>{r.category} · {r.size}</strong>
      <p className="muted">{data.organizations.find(o=>o._id===r.organizationId)?.name} · {r.available} of {r.quantity} items available</p></div>)}
    {!data.sample&&<details><summary>Add recipient or request</summary>
      <form className="inline-form" onSubmit={saveOrg}>
        <label>Organization name<input required value={orgName} onChange={e=>setOrgName(e.target.value)}/></label>
        <SelectField label="Organization type" value={type} onChange={setType} options={data.organizationTypes}/>
        <button className="button secondary" disabled={busy}>Add organization</button>
      </form>
      {reviewed.length>0&&<form className="inline-form" onSubmit={saveRequest}>
        <label>Reviewed organization<select required value={orgId} onChange={e=>setOrgId(e.target.value)}>
          <option value="">Select an organization</option>{reviewed.map(o=><option key={o._id} value={o._id}>{o.name}</option>)}</select></label>
        <SelectField label="Category" value={category} onChange={setCategory} options={data.categories}/>
        <SelectField label="Size" value={size} onChange={setSize} options={data.sizes}/>
        <label>Requested items<input required type="number" min="1" max="10000" step="1" value={quantity} onChange={e=>setQuantity(e.target.value)}/></label>
        <button className="button secondary" disabled={busy}>Add request</button>
      </form>}
    </details>}
    {error&&<p className="error" role="alert">{error}</p>}
  </section>;
}

export default function TextileReuse() {
  const [sample,setSample]=useState(false),[data,setData]=useState(null),[error,setError]=useState(''),[notice,setNotice]=useState('');
  const [loadingSample,setLoadingSample]=useState(false);
  const refresh=useCallback(async()=>{
    try {const response=await axios.get('/api/textiles',{params:{sample}});setData({...response.data,sample});setError('');}
    catch(err) {setError(errorText(err));}
  },[sample]);
  useEffect(()=>{refresh();},[refresh]);
  async function saved(message) {await refresh();setNotice(message);}
  async function loadSamples() {
    setLoadingSample(true);setError('');
    try {await axios.post('/api/textiles/samples');setSample(true);setNotice('Sample workflows loaded.');}
    catch(err) {setError(errorText(err));} finally {setLoadingSample(false);}
  }
  return <div className="app"><WorkspaceHeader/>
    <main className="dashboard textile-page">
      <div className="textile-intro"><div><h1>Textile Reuse</h1><p>One Community. Less Waste. More Hope.</p></div><Shirt size={34} aria-hidden="true"/></div>
      <div className="impact-strip"><span><strong>Environment</strong>Reduce textile waste</span><span><strong>Community</strong>Share reusable clothing</span><span><strong>Circular economy</strong>Recover textile materials</span></div>
      {error&&<div className="panel"><p className="error" role="alert">{error}</p><button className="button secondary" onClick={refresh}>Retry</button></div>}
      {(!data||data.sample!==sample)&&!error&&<div className="panel skeleton" role="status">Loading textile workspace…</div>}
      {data&&<>
        <div className="sample-controls">
          <button className={'button '+(!sample?'primary':'secondary')} onClick={()=>setSample(false)}>Current records</button>
          {data.sampleAvailable&&<button className={'button '+(sample?'primary':'secondary')} onClick={()=>setSample(true)}>Sample workflows</button>}
          {data.localMode&&!data.sampleAvailable&&<button className="button secondary" disabled={loadingSample} onClick={loadSamples}>{loadingSample?'Loading…':'Load sample workflows'}</button>}
        </div>
        {data.sample===sample&&<>
        {sample&&<p className="sample-label">Fictional sample records. Changes here affect samples only.</p>}
        <section className="panel textile-panel"><h2>Textile impact</h2>
          <div className="impact-grid">{Object.entries(labels).map(([key,label])=><div className="impact-card" key={key}><strong>{data.metrics[key]}</strong><span>{label}</span></div>)}</div>
          {data.metrics.collected>0?<Suspense fallback={<div className="skeleton" role="status">Loading chart…</div>}><TextileChart metrics={data.metrics}/></Suspense>:
            <p className="empty-state">No collected textiles yet</p>}
        </section>
        {!sample&&<DonationForm data={data} onSave={saved}/>}
        <section className="panel textile-panel"><h2>Donation tracking</h2>
          {data.donations.length?<div className="donation-list">{data.donations.map(d=><DonationCard key={d._id} donation={d} data={data} onSave={saved}/>)}</div>:
            <p className="empty-state">No donations yet.</p>}
          {!sample&&!data.donations.length&&<a className="button secondary" href="#donate">Submit a donation <ArrowRight size={16}/></a>}
        </section>
        <RecipientRegistry data={data} onSave={saved}/>
        </>}
      </>}
      {notice&&<p className="textile-notice" role="status">{notice}</p>}
    </main>
  </div>;
}
