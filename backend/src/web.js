import express from 'express';
import { access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const builtWeb=fileURLToPath(new URL('../../frontend/dist/',import.meta.url));

export async function mountWeb(app,directory=builtWeb) {
  const index=path.join(directory,'index.html');
  await access(index);
  // Keep API and upload paths separate from client-side routes.
  app.use(['/api','/uploads'],(_req,res)=>res.status(404).json({error:'Not found.'}));
  app.use(express.static(directory));
  app.get('/{*path}',(_req,res)=>res.sendFile('index.html',{root:directory}));
}
