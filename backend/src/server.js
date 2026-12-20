import 'dotenv/config';
import { app } from './app.js';
import { connect } from './data.js';
import { seed } from './seed.js';
import { prepareImageStorage } from './images.js';
import { mountWeb } from './web.js';
try {
  await prepareImageStorage();
  const storage = await connect();
  if (storage === 'local development file') await seed();
  if (process.env.SERVE_WEB === 'true') await mountWeb(app);
  const port = Number(process.env.PORT || 5001);
  const host=process.env.HOST || '127.0.0.1';
  const server=app.listen(port,host,()=>console.log('EcoNexus API on http://'+host+':'+server.address().port+' ('+storage+')'));
} catch {
  console.error('EcoNexus could not start. Check the database and image storage configuration.');
  process.exitCode = 1;
}
