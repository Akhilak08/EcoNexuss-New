import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import path from 'node:path';
import express from 'express';
import { mountWeb } from '../src/web.js';

test('built web entry serves client routes alongside API routes',async()=>{
  const root=path.resolve('.');
  const directory=await mkdtemp(path.join(root,'.test-run-'));
  let server;
  try {
    await writeFile(path.join(directory,'index.html'),'<html><body>Web fixture</body></html>');
    const app=express();
    app.get('/api/health',(_req,res)=>res.json({status:'ok'}));
    await mountWeb(app,directory);
    server=app.listen(0,'127.0.0.1');
    await new Promise(resolve=>server.once('listening',resolve));
    const base='http://127.0.0.1:'+server.address().port;
    assert.deepEqual(await (await fetch(base+'/api/health')).json(),{status:'ok'});
    assert.match(await (await fetch(base+'/textiles')).text(),/Web fixture/);
    assert.equal((await fetch(base+'/api/missing')).status,404);
    assert.equal((await fetch(base+'/uploads/missing')).status,404);
  } finally {
    if(server) await new Promise(resolve=>server.close(resolve));
    if(path.dirname(directory)===root&&path.basename(directory).startsWith('.test-run-'))
      await rm(directory,{recursive:true,force:true});
  }
});
