import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import path from 'node:path';

test('textile collection, matching, repair, recycling and samples', {timeout:90000}, async () => {
  const original=process.cwd();
  const root=path.resolve('.');
  const directory=await mkdtemp(path.join(root,'.test-run-'));
  process.env.DATA_MODE='local';
  process.env.IMAGE_STORAGE='local';
  let server;
  try {
    process.chdir(directory);
    const db=await import('../src/data.js');
    const {seed}=await import('../src/seed.js');
    const {app}=await import('../src/app.js');
    await db.connect();
    await seed();
    server=app.listen(0,'127.0.0.1');
    await new Promise(resolve=>server.once('listening',resolve));
    const base='http://127.0.0.1:'+server.address().port;
    const json=(method,body)=>({method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    async function request(url,options={}) {
      const response=await fetch(base+'/api/textiles'+url,options);
      return {status:response.status,body:await response.json()};
    }
    const post=(url,body)=>request(url,json('POST',body));
    const patch=(url,body)=>request(url,json('PATCH',body));
    const workflow=(id,action,fields={})=>patch('/'+id+'/workflow',{action,...fields});
    const initial=await request('');
    assert.equal(initial.body.metrics.collected,0);
    assert.deepEqual(initial.body.donations,[]);
    assert.equal(initial.body.sampleAvailable,false);
    const details={category:'T-shirts',size:'M',quantity:'4',condition:'Good',location:'Test pickup point',lat:'12.9',lng:'77.6'};
    function form(fields,image) {
      const body=new FormData();
      Object.entries(fields).forEach(([key,value])=>body.append(key,value));
      if(image) body.append('photo',image,'photo.png');
      return {method:'POST',body};
    }
    assert.equal((await request('',form({...details,quantity:'0'}))).status,400);
    assert.equal((await request('',form({...details,lat:'99'}))).status,400);
    assert.equal((await request('',form(details,new Blob(['bad'],{type:'text/plain'})))).status,400);
    const image=new Blob([Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/aXsAAAAASUVORK5CYII=','base64')],{type:'image/png'});
    const created=await request('',form(details,image));
    assert.equal(created.status,201);
    const id=created.body._id;
    assert.ok(id);
    assert.equal(created.body.lat,12.9);
    assert.equal((await fetch(base+created.body.photos[0])).status,200);
    assert.equal((await workflow(id,'complete')).status,409);
    assert.equal((await workflow(id,'schedule',{note:'Tomorrow'})).status,200);
    assert.equal((await workflow(id,'collect')).status,200);
    assert.equal((await workflow(id,'quality-check')).body.suggestedClassification,'Wearable');
    assert.equal((await workflow(id,'classify',{classification:'Wearable'})).status,200);
    const org=await post('/organizations',{name:'Test recipient',type:'Community centre'});
    assert.equal(org.status,201);
    const demand={organizationId:org.body._id,category:'T-shirts',size:'M',quantity:5};
    assert.equal((await post('/requests',demand)).status,400);
    assert.equal((await patch('/organizations/'+org.body._id+'/review',{note:'Test review'})).status,200);
    const req=await post('/requests',demand);
    assert.equal(req.status,201);
    assert.equal((await workflow(id,'route',{route:'recycling',outputs:['Cleaning cloths']})).status,400);
    assert.equal((await workflow(id,'route',{route:'redistribution',requestId:req.body._id})).status,200);
    assert.equal((await request('')).body.requests[0].available,1);
    assert.equal((await workflow(id,'complete')).body.status,'Completed');
    assert.equal((await workflow(id,'complete')).status,409);
    assert.equal((await request('')).body.requests[0].fulfilledQuantity,4);
    async function classified(condition,classification) {
      const result=await request('',form({...details,condition}));
      const next=result.body._id;
      for(const [action,fields] of [['schedule',{note:'Pickup arranged'}],['collect',{}],['quality-check',{}],['classify',{classification}]])
        assert.equal((await workflow(next,action,fields)).status,200);
      return next;
    }
    const repair=await classified('Needs repair','Repairable');
    assert.equal((await workflow(repair,'route',{route:'repair'})).status,200);
    assert.equal((await workflow(repair,'repair-complete',{wearable:false,note:'Inspection'})).status,400);
    assert.equal((await workflow(repair,'repair-complete',{wearable:true,note:'Seam repaired'})).body.classification,'Wearable');
    assert.equal((await workflow(repair,'route',{route:'redistribution',requestId:req.body._id})).status,400);
    const damaged=await classified('Damaged','Damaged');
    assert.equal((await workflow(damaged,'route',{route:'recycling',outputs:[]})).status,400);
    assert.equal((await workflow(damaged,'route',{route:'recycling',outputs:['Cleaning cloths','Reusable bags']})).status,200);
    assert.equal((await workflow(damaged,'complete')).body.status,'Completed');
    const metrics=(await request('')).body.metrics;
    assert.deepEqual(metrics,{collected:12,wearable:8,redistributed:4,recycling:4,repaired:4,completed:2});
    assert.equal((await post('/samples',{})).status,200);
    assert.equal((await post('/samples',{})).status,200);
    const samples=(await request('?sample=true')).body;
    assert.equal(samples.donations.length,3);
    assert.ok(samples.donations.every(d=>d.sample));
    assert.equal((await request('')).body.donations.length,3);
    const sampleRepair=samples.donations.find(d=>d.classification==='Repairable');
    const sampleRequest=samples.requests.find(r=>r.category===sampleRepair.category&&r.size===sampleRepair.size);
    assert.ok(sampleRequest.available>=sampleRepair.quantity);
    assert.equal((await workflow(sampleRepair._id,'repair-complete',{wearable:true,note:'Sample inspection'})).status,200);
    assert.equal((await workflow(sampleRepair._id,'route',{route:'redistribution',requestId:sampleRequest._id})).status,200);
    assert.equal((await workflow(sampleRepair._id,'complete')).body.status,'Completed');
    const gpsOnly=await request('',form({...details,location:''}));
    assert.equal(gpsOnly.status,201);
    assert.match(gpsOnly.body.location,/Coordinates/);
    await db.connect();
    assert.equal((await db.get('textileDonations',id)).status,'Completed');
  } finally {
    if(server) await new Promise(resolve=>server.close(resolve));
    process.chdir(original);
    if(path.dirname(directory)===root&&path.basename(directory).startsWith('.test-run-'))
      await rm(directory,{recursive:true,force:true});
  }
});
