import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import path from 'node:path';

test('local civic reporting and challenge workflow', async () => {
  const original = process.cwd();
  const previousMongo = process.env.MONGODB_URI;
  const previousGemini = process.env.GEMINI_API_KEY;
  const previousMode = process.env.DATA_MODE;
  const previousStorage = process.env.IMAGE_STORAGE;
  process.env.DATA_MODE = 'local';
  process.env.IMAGE_STORAGE = 'local';
  delete process.env.MONGODB_URI;
  delete process.env.GEMINI_API_KEY;
  const testRoot = path.resolve('.'); 
  const directory = await mkdtemp(path.join(testRoot, '.test-run-'));
  let server;
  try {
    process.chdir(directory);
    const db = await import('../src/data.js');
    const { app } = await import('../src/app.js');
    process.env.DATA_MODE = 'mongo';
    await assert.rejects(()=>db.connect(),/MONGODB_URI is required/);
    process.env.DATA_MODE = 'local';
    await db.connect();
    const { seed } = await import('../src/seed.js');
    await seed();
    assert.equal((await db.all('reports')).length,0);
    assert.equal((await db.all('challenges')).length,0);
    assert.equal((await db.all('posts')).length,0);
    await db.add('challenges', {_id:'test-challenge',name:'Clean Your Street',points:30});
    server = app.listen(0,'127.0.0.1');
    await new Promise(resolve => server.once('listening',resolve));
    const base = 'http://127.0.0.1:'+server.address().port;
    async function request(url, options={}) {
      const response = await fetch(base+url,options);
      return { status:response.status, body:await response.json() };
    }
    const json = (method,body) => ({method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    assert.equal((await request('/api/health')).body.status,'ok');
    const image = new Blob([Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/aXsAAAAASUVORK5CYII=','base64')],{type:'image/png'});
    const analysis = new FormData(); analysis.append('image',image,'sample.png');
    assert.equal((await request('/api/reports/analyze',{method:'POST',body:analysis})).status,503);
    const form = new FormData();
    for (const [key,value] of Object.entries({title:'Blocked drain',description:'Drain needs clearing',category:'Drainage problems',location:'Main Street',lat:'12.98',lng:'77.64'})) form.append(key,value);
    form.append('aiAnalysis',JSON.stringify({category:'Drainage problems',severity:'Medium',description:'A blocked drain is visible.',recommendations:['Request drain clearance.'],environmentalImpact:'Possible standing water.',uncertainty:'Depth is unknown.'}));
    form.append('images',image,'sample.png');
    const report = await request('/api/reports',{method:'POST',body:form});
    assert.equal(report.status,201);
    assert.equal(report.body.images.length,1);
    assert.equal((await fetch(base+report.body.images[0])).status,200);
    assert.equal(report.body.status,'Pending');
    assert.equal(report.body.aiAnalysis.uncertainty,'Depth is unknown.');
    assert.equal((await request('/api/reports/'+report.body._id+'/status',json('PATCH',{status:'Assigned',assignedTeam:'Street crew'}))).status,200);
    assert.equal((await request('/api/reports/'+report.body._id+'/status',json('PATCH',{status:'In Progress'}))).body.status,'In Progress');
    const resolution = new FormData();
    resolution.append('photos',image,'cleared.png');
    resolution.append('wasteRecoveredKg','12.5');
    resolution.append('impactFactor','0.4');
    resolution.append('factorSource','Illustrative test factor');
    resolution.append('remark','Cleared');
    const resolved = await request('/api/reports/'+report.body._id+'/resolution',{method:'POST',body:resolution});
    assert.equal(resolved.status,200);
    assert.equal(resolved.body.resolution.wasteRecoveredKg,12.5);
    assert.equal(resolved.body.resolution.photos.length,1);
    assert.equal(resolved.body.assignedTeam,'Street crew');
    await request('/api/reports/'+report.body._id+'/status',json('PATCH',{status:'Resolved'}));
    const joined = await request('/api/challenges/test-challenge/join',{method:'POST'});
    const evidence = new FormData(); evidence.append('evidence',image,'proof.png');
    const submitted = await request('/api/challenges/test-challenge/complete',{method:'POST',body:evidence});
    assert.equal(submitted.body.status,'Awaiting review');
    await request('/api/participations/'+joined.body._id+'/verify',json('PATCH',{approved:true}));
    const post = await request('/api/community',json('POST',{text:'Use reusable bags.'}));
    assert.equal(post.status,201);
    await request('/api/community/'+post.body._id+'/like',{method:'PATCH'});
    await request('/api/community/'+post.body._id+'/comments',json('POST',{text:'Agreed.'}));
    const workspace = (await request('/api/workspace')).body;
    assert.equal(workspace.users[0].points,40);
    assert.equal(workspace.rewards.length,2);
    assert.equal(workspace.participations[0].status,'Completed');
    assert.equal(workspace.reports[0].status,'Resolved');
    assert.ok(workspace.notifications.length);
    assert.equal(workspace.posts[0].likes.length,1);
    assert.equal(workspace.posts[0].comments[0].text,'Agreed.');
    const member = await request('/api/users/alex',json('PATCH',{name:'Workspace member',neighbourhood:'Central',city:'Example city',badges:workspace.users[0].badges}));
    assert.equal(member.body.name,'Workspace member');
    await db.connect();
    assert.equal((await db.get('reports',report.body._id)).status,'Resolved');
    assert.equal((await db.get('users','alex')).points,40);
  } finally {
    if (server) await new Promise(resolve => server.close(resolve));
    process.chdir(original);
    if (previousMongo !== undefined) process.env.MONGODB_URI = previousMongo;
    if (previousGemini !== undefined) process.env.GEMINI_API_KEY = previousGemini;
    if (previousMode === undefined) delete process.env.DATA_MODE;
    else process.env.DATA_MODE = previousMode;
    if (previousStorage === undefined) delete process.env.IMAGE_STORAGE;
    else process.env.IMAGE_STORAGE = previousStorage;
    if (path.dirname(directory) === testRoot && path.basename(directory).startsWith('.test-run-')) await rm(directory,{recursive:true,force:true});
  }
});

test('Gemini response handling preserves uncertainty and rejects incomplete results', async () => {
  const { analyze, normalizeAnalysis } = await import('../src/ai.js');
  assert.throws(()=>normalizeAnalysis({category:'Garbage accumulation'}));
  assert.equal(normalizeAnalysis({unclear:true}).unclear,true);
  const previous = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = 'test-only';
  try {
    const result = await analyze({mimetype:'image/png',buffer:Buffer.from('test')},'Waste beside a road',async ()=>({
      ok:true, json:async()=>({candidates:[{content:{parts:[{text:JSON.stringify({
        category:'Garbage accumulation',severity:'Medium',title:'Roadside waste',description:'Waste is visible.',
        recommendations:['Arrange collection.'],department:'Sanitation',environmentalImpact:'Possible litter spread.',uncertainty:'Material is unclear.'
      })}]}}]})
    }));
    assert.equal(result.category,'Garbage accumulation');
    assert.equal(result.uncertainty,'Material is unclear.');
    await assert.rejects(()=>analyze({mimetype:'image/png',buffer:Buffer.from('test')},'',async()=>{throw new Error('offline');}),/unavailable/);
  } finally {
    if (previous === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = previous;
  }
});

test('cloud image storage returns the provider URL and propagates failures', async () => {
  const { storeImage } = await import('../src/images.js');
  const previous = process.env.IMAGE_STORAGE;
  process.env.IMAGE_STORAGE = 'cloudinary';
  try {
    const file = {mimetype:'image/png',buffer:Buffer.from('test image')};
    const url = await storeImage(file,async received=>{
      assert.equal(received,file);
      return 'https://example.invalid/image.png';
    });
    assert.equal(url,'https://example.invalid/image.png');
    await assert.rejects(()=>storeImage(file,async()=>{throw new Error('unavailable');}),/unavailable/);
  } finally {
    if (previous === undefined) delete process.env.IMAGE_STORAGE;
    else process.env.IMAGE_STORAGE = previous;
  }
});
