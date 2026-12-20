import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

test('API entry point starts with a fresh local workspace', {timeout:90000}, async ()=>{
  const root=path.resolve('.');
  const directory=await mkdtemp(path.join(root,'.test-run-'));
  const entry=fileURLToPath(new URL('../src/server.js',import.meta.url));
  const child=spawn(process.execPath,[entry],{cwd:directory,env:{...process.env,HOST:'127.0.0.1',PORT:'0',SERVE_WEB:'false',DATA_MODE:'local',IMAGE_STORAGE:'local'},stdio:['ignore','pipe','pipe']});
  const closed=new Promise(resolve=>child.once('close',resolve));
  try {
    const base=await new Promise((resolve,reject)=>{
      let output='';
      const timer=setTimeout(()=>reject(new Error('API startup timed out.')),60000);
      child.stdout.on('data',chunk=>{
        output+=chunk;
        const match=output.match(/http:\/\/127\.0\.0\.1:\d+/);
        if(match) { clearTimeout(timer); resolve(match[0]); }
      });
      child.once('error',error=>{clearTimeout(timer);reject(error);});
      child.once('exit',code=>{clearTimeout(timer);reject(new Error('API exited with code '+code));});
    });
    assert.equal((await fetch(base+'/api/health')).status,200);
    const workspace=await (await fetch(base+'/api/workspace')).json();
    assert.equal(workspace.dataMode,'local');
    assert.deepEqual(workspace.reports,[]);
  } finally {
    child.kill();
    await closed;
    if(path.dirname(directory)===root && path.basename(directory).startsWith('.test-run-')) await rm(directory,{recursive:true,force:true});
  }
});
