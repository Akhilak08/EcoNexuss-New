import { Router } from 'express';
import multer from 'multer';
import * as db from './data.js';
import { storeImage } from './images.js';

export const textileCategories=['T-shirts','Shirts','Trousers','Dresses','Outerwear','Children’s clothing','Other textiles'];
export const textileSizes=['XS','S','M','L','XL','Children','Mixed','Not applicable'];
export const textileConditions=['Good','Needs repair','Damaged'];
export const textileClasses=['Wearable','Repairable','Damaged'];
export const textileStatuses=['Submitted','Collection scheduled','Collected','Quality checked','Classified','Routing initiated','Completed'];
export const textileOutputs=['Cleaning cloths','Reusable bags','Cushion filling','Other textile products'];
const organizationTypes=['NGO','Orphanage','Community centre','Other organization'];
const photo=multer({storage:multer.memoryStorage(),limits:{fileSize:5*1024*1024,files:1},
  fileFilter:(_req,file,done)=>['image/jpeg','image/png','image/webp'].includes(file.mimetype)
    ?done(null,true):done(Object.assign(new Error('Choose a JPEG, PNG or WebP photo.'),{status:400}))}).single('photo');
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status});};
const text=(value,label,max=200)=>{
  if(typeof value!=='string'||!value.trim()||value.trim().length>max) fail('Enter a valid '+label+'.');
  return value.trim();
};
const choice=(value,options,label)=>{if(!options.includes(value)) fail('Choose a valid '+label+'.');return value;};
const quantity=value=>{const n=Number(value);if(!Number.isInteger(n)||n<1||n>10000) fail('Quantity must be a whole number from 1 to 10,000.');return n;};
const event=(status,notes='')=>({status,notes,at:new Date().toISOString()});
export const suggestClass=condition=>({'Good':'Wearable','Needs repair':'Repairable','Damaged':'Damaged'}[condition]||null);
const isSample=(record,sample)=>Boolean(record.sample)===sample;
const includesStatus=(donation,status)=>donation.status===status||(donation.history||[]).some(h=>h.status===status);

export function textileMetrics(donations) {
  const sum=predicate=>donations.filter(predicate).reduce((n,d)=>n+d.quantity,0);
  return {
    collected:sum(d=>includesStatus(d,'Collected')),
    wearable:sum(d=>d.classification==='Wearable'),
    redistributed:sum(d=>d.route==='redistribution'&&d.status==='Completed'),
    recycling:sum(d=>d.route==='recycling'&&['Routing initiated','Completed'].includes(d.status)),
    repaired:sum(d=>Boolean(d.repair?.inspectedAt)),
    completed:donations.filter(d=>d.status==='Completed').length
  };
}

export function createTextileRouter({workspaceProfile}) {
  const router=Router();
  // Serialize workflow changes within this API process.
  let pending=Promise.resolve();
  const serial=fn=>{
    const result=pending.then(fn);
    pending=result.catch(()=>{});
    return result;
  };
  const requireRecord=async(collection,id)=>{
    const record=await db.get(collection,id);
    if(!record) fail('Record not found.',404);
    return record;
  };
  async function remaining(request,donations) {
    const reserved=donations.filter(d=>d.requestId===request._id&&d.status==='Routing initiated'&&d.route==='redistribution')
      .reduce((n,d)=>n+d.quantity,0);
    return request.quantity-(request.fulfilledQuantity||0)-reserved;
  }
  router.get('/',async(req,res)=>{
    const sample=req.query.sample==='true';
    const [allDonations,organizations,requests]=await Promise.all(['textileDonations','textileOrganizations','textileRequests'].map(db.all));
    const donations=allDonations.filter(d=>isSample(d,sample)).sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt));
    res.json({donations,organizations:organizations.filter(o=>isSample(o,sample)),
      requests:await Promise.all(requests.filter(r=>isSample(r,sample)).map(async r=>({...r,available:await remaining(r,donations)}))),
      metrics:textileMetrics(donations),sampleAvailable:allDonations.some(d=>d.sample),
      localMode:db.dataMode()==='local',categories:textileCategories,sizes:textileSizes,
      conditions:textileConditions,classes:textileClasses,statuses:textileStatuses,outputs:textileOutputs,organizationTypes});
  });
  router.post('/',photo,async(req,res)=>{
    const profile=await workspaceProfile();
    const {category,size,condition,location,lat,lng}=req.body;
    choice(category,textileCategories,'category');choice(size,textileSizes,'size');choice(condition,textileConditions,'condition');
    const count=quantity(req.body.quantity);
    if((lat||lng)&&(!lat||!lng||!Number.isFinite(Number(lat))||!Number.isFinite(Number(lng))||Math.abs(Number(lat))>90||Math.abs(Number(lng))>180)) fail('Enter valid coordinates.');
    const address=text(location?.trim() || (lat&&lng ? `Coordinates ${lat}, ${lng}` : ''),'pickup location');
    const image=req.file?await storeImage(req.file):null;
    const record=await db.add('textileDonations',{donor:profile._id,category,size,quantity:count,condition,
      location:address,...(lat&&lng?{lat:Number(lat),lng:Number(lng)}:{}),photos:image?[image]:[],
      status:'Submitted',history:[event('Submitted')],sample:false});
    res.status(201).json(record);
  });
  router.patch('/:id/workflow',async(req,res)=>{
    const result=await serial(async()=>{
      const d=await requireRecord('textileDonations',req.params.id);
      const {action}=req.body;
      let changes={}, next;
      const requireStatus=status=>{if(d.status!==status) fail('This action is unavailable at the current stage.',409);};
      if(action==='schedule') {
        requireStatus('Submitted');next='Collection scheduled';
        changes.collectionNote=text(req.body.note,'collection details');
      } else if(action==='collect') {requireStatus('Collection scheduled');next='Collected';}
      else if(action==='quality-check') {requireStatus('Collected');next='Quality checked';changes.suggestedClassification=suggestClass(d.condition);}
      else if(action==='classify') {
        requireStatus('Quality checked');next='Classified';
        changes.classification=choice(req.body.classification,textileClasses,'classification');
        changes.review={classification:changes.classification,note:typeof req.body.note==='string'?req.body.note.trim().slice(0,200):'',at:new Date().toISOString()};
      } else if(action==='route') {
        requireStatus('Classified');next='Routing initiated';
        const route=choice(req.body.route,['redistribution','repair','recycling'],'route');
        const expected={Wearable:'redistribution',Repairable:'repair',Damaged:'recycling'}[d.classification];
        if(route!==expected) fail('Choose the route for the reviewed classification.');
        changes={route};
        if(route==='redistribution') {
          const r=await requireRecord('textileRequests',req.body.requestId);
          const org=await requireRecord('textileOrganizations',r.organizationId);
          if(Boolean(r.sample)!==Boolean(d.sample)||org.reviewStatus!=='Reviewed'||r.category!==d.category||r.size!==d.size||
            await remaining(r,await db.all('textileDonations'))<d.quantity) fail('Choose a matching reviewed request with enough remaining quantity.');
          changes.requestId=r._id;
        }
        if(route==='recycling') {
          if(!Array.isArray(req.body.outputs)||!req.body.outputs.length||req.body.outputs.some(o=>!textileOutputs.includes(o))) fail('Select at least one possible output.');
          changes.outputs=[...new Set(req.body.outputs)];
        }
      } else if(action==='repair-complete') {
        requireStatus('Routing initiated');
        if(d.route!=='repair') fail('This donation is not in repair.');
        if(req.body.wearable!==true) fail('Confirm the repaired items passed inspection.');
        next='Classified';changes={classification:'Wearable',route:'',repair:{inspectedAt:new Date().toISOString(),note:text(req.body.note,'inspection note')}};
      } else if(action==='complete') {
        requireStatus('Routing initiated');
        if(d.route==='repair') fail('Record the repair inspection first.');
        next='Completed';
        if(d.route==='redistribution') {
          const r=await requireRecord('textileRequests',d.requestId);
          await db.update('textileRequests',r._id,{fulfilledQuantity:(r.fulfilledQuantity||0)+d.quantity});
        }
      } else fail('Unknown workflow action.');
      return db.update('textileDonations',d._id,{...changes,status:next,history:[...(d.history||[]),event(next,action==='repair-complete'?'Repair inspected':'')]});
    });
    res.json(result);
  });
  router.post('/organizations',async(req,res)=>{
    await workspaceProfile();
    const org=await db.add('textileOrganizations',{name:text(req.body.name,'organization name'),
      type:choice(req.body.type,organizationTypes,'organization type'),reviewStatus:'Pending review',sample:false});
    res.status(201).json(org);
  });
  router.patch('/organizations/:id/review',async(req,res)=>{
    const org=await requireRecord('textileOrganizations',req.params.id);
    if(org.reviewStatus!=='Pending review') fail('Organization has already been reviewed.',409);
    const note=text(req.body.note,'review reference');
    res.json(await db.update('textileOrganizations',org._id,{reviewStatus:'Reviewed',reviewNote:note,reviewedAt:new Date().toISOString()}));
  });
  router.post('/requests',async(req,res)=>{
    await workspaceProfile();
    const org=await requireRecord('textileOrganizations',req.body.organizationId);
    if(org.reviewStatus!=='Reviewed'||org.sample) fail('Choose a reviewed organization.');
    const record=await db.add('textileRequests',{organizationId:org._id,
      category:choice(req.body.category,textileCategories,'category'),size:choice(req.body.size,textileSizes,'size'),
      quantity:quantity(req.body.quantity),fulfilledQuantity:0,sample:false});
    res.status(201).json(record);
  });
  router.post('/samples',async(_req,res)=>{
    if(db.dataMode()!=='local') fail('Sample workflows are available in local mode only.');
    await serial(async()=>{
      if((await db.all('textileDonations')).some(d=>d.sampleKey==='textile-example-wearable')) return;
      const org=await db.add('textileOrganizations',{name:'Sample community centre',type:'Community centre',reviewStatus:'Reviewed',
        reviewNote:'Fictional example for demonstration',reviewedAt:new Date().toISOString(),sample:true,sampleKey:'textile-example-org'});
      const request=await db.add('textileRequests',{organizationId:org._id,category:'T-shirts',size:'M',quantity:12,fulfilledQuantity:6,sample:true,sampleKey:'textile-example-request'});
      await db.add('textileRequests',{organizationId:org._id,category:'Outerwear',size:'M',quantity:3,fulfilledQuantity:0,sample:true,sampleKey:'textile-example-repair-request'});
      const base={location:'Sample collection point',photos:[],sample:true,condition:'Good',size:'M'};
      const history=status=>textileStatuses.slice(0,textileStatuses.indexOf(status)+1).map(s=>event(s,'Sample workflow'));
      await db.add('textileDonations',{...base,category:'T-shirts',quantity:6,classification:'Wearable',suggestedClassification:'Wearable',
        route:'redistribution',requestId:request._id,status:'Completed',history:history('Completed'),sampleKey:'textile-example-wearable'});
      await db.add('textileDonations',{...base,category:'Outerwear',quantity:3,condition:'Needs repair',classification:'Repairable',
        suggestedClassification:'Repairable',route:'repair',status:'Routing initiated',history:history('Routing initiated'),sampleKey:'textile-example-repair'});
      await db.add('textileDonations',{...base,category:'Other textiles',size:'Not applicable',quantity:8,condition:'Damaged',
        classification:'Damaged',suggestedClassification:'Damaged',route:'recycling',outputs:['Cleaning cloths'],
        status:'Routing initiated',history:history('Routing initiated'),sampleKey:'textile-example-recycle'});
    });
    res.json({ok:true});
  });
  return router;
}
