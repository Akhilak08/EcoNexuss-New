cd 

import 'dotenv/config';

import { app } from './app.js';
import { connect } from './data.js';
import { seed } from './seed.js';
import { prepareImageStorage } from './images.js';
import { mountWeb } from './web.js';

try {
  // Prepare image storage
  await prepareImageStorage();

  // Connect to database
  const storage = await connect();

  // Seed data only for local development
  if (storage === 'local development file') {
    await seed();
  }

  // Mount frontend if enabled
  if (process.env.SERVE_WEB === 'true') {
    await mountWeb(app);
  }

  // Server configuration
  const port = Number(process.env.PORT || 5001);
  const host = process.env.HOST || '127.0.0.1';

  // Start server
  const server = app.listen(port, host);

  server.on('listening', () => {
    console.log(
      `EcoNexus API on http://${host}:${port} (${storage})`
    );
  });

  server.on('error', (error) => {
    console.error('Server error:', error.message);
  });

} catch (error) {
  console.error('Actual startup error:', error);
  process.exitCode = 1;
}
