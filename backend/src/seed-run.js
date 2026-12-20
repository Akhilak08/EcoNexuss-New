import 'dotenv/config';
import { connect } from './data.js';
import { seed } from './seed.js';
import mongoose from 'mongoose';
if (process.env.DATA_MODE !== 'local') throw new Error('Sample seeding requires DATA_MODE=local.');
console.log('Database:', await connect());
await seed();
await mongoose.disconnect();
console.log('Sample data ready.');
