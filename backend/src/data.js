import mongoose from 'mongoose';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

const definitions = {
  users: { name: String, neighbourhood: String, city: String, points: Number, badges: [String] },
  reports: { title: String, description: String, category: String, severity: String, location: String, lat: Number, lng: Number, images: [String], status: String, department: String, reporter: String, history: [mongoose.Schema.Types.Mixed], aiAnalysis: mongoose.Schema.Types.Mixed, assignedTeam: String, resolution: mongoose.Schema.Types.Mixed },
  challenges: { name: String, description: String, category: String, start: String, end: String, points: Number, difficulty: String, instructions: String },
  participations: { user: String, challenge: String, status: String, evidence: String },
  rewards: { user: String, source: String, points: Number, description: String },
  notifications: { user: String, message: String, read: Boolean },
  posts: { author: String, authorId: String, text: String, images: [String], likes: [String], comments: [mongoose.Schema.Types.Mixed], hidden: Boolean },
  messages: { text: String },
  textileDonations: {
    donor:String, category:String, size:String, quantity:Number, condition:String,
    location:String, lat:Number, lng:Number, photos:[String], status:String, collectionNote:String,
    suggestedClassification:String, classification:String, review:mongoose.Schema.Types.Mixed,
    route:String, requestId:String, outputs:[String], repair:mongoose.Schema.Types.Mixed,
    history:[mongoose.Schema.Types.Mixed], sample:Boolean, sampleKey:String
  },
  textileOrganizations: { name:String, type:String, reviewStatus:String, reviewNote:String, reviewedAt:String, sample:Boolean, sampleKey:String },
  textileRequests: { organizationId:String, category:String, size:String, quantity:Number, fulfilledQuantity:Number, sample:Boolean, sampleKey:String }
};
const models = Object.fromEntries(Object.entries(definitions).map(([name, fields]) => [
  name, mongoose.model(name, new mongoose.Schema({ _id: String, ...fields }, { timestamps: true, versionKey: false }))
]));
let mongo = false;
let state;
const file = path.resolve('data', 'development.json');
let queue = Promise.resolve();
export async function connect() {
  const mode = process.env.DATA_MODE || 'mongo';
  if (!['mongo','local'].includes(mode)) throw new Error('DATA_MODE must be mongo or local.');
  if (mode === 'mongo') {
    if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is required in MongoDB mode. Set DATA_MODE=local only for a local demonstration.');
    await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
    mongo = true;
  } else {
    try { state = JSON.parse(await readFile(file, 'utf8')); }
    catch (error) {
      if (error.code !== 'ENOENT') throw error;
      state = Object.fromEntries(Object.keys(definitions).map(k => [k, []]));
    }
    for (const name of Object.keys(definitions)) state[name] ||= [];
  }
  return mongo ? 'MongoDB' : 'local development file';
}
export function dataMode() { return mongo ? 'mongo' : 'local'; }
export async function ping() {
  if (mongo) await mongoose.connection.db.admin().ping();
  else if (!state) throw new Error('Development store is not initialized.');
}
function persist() {
  if (mongo) return Promise.resolve();
  const snapshot = JSON.stringify(state, null, 2);
  queue = queue.then(async () => { await mkdir(path.dirname(file), { recursive: true }); await writeFile(file, snapshot); });
  return queue;
}
export async function all(name) {
  return mongo ? models[name].find().lean() : structuredClone(state[name]);
}
export async function get(name, id) {
  return mongo ? models[name].findById(id).lean() : structuredClone(state[name].find(x => x._id === id) ?? null);
}
export async function add(name, value) {
  const record = { ...value, _id: value._id || randomUUID(), createdAt: value.createdAt || new Date().toISOString(), updatedAt: new Date().toISOString() };
  if (mongo) return (await models[name].create(record)).toObject();
  state[name].push(record); await persist(); return structuredClone(record);
}
export async function update(name, id, value) {
  if (mongo) return models[name].findByIdAndUpdate(id, value, { new: true }).lean();
  const index = state[name].findIndex(x => x._id === id);
  if (index < 0) return null;
  state[name][index] = { ...state[name][index], ...value, updatedAt: new Date().toISOString() };
  await persist(); return structuredClone(state[name][index]);
}
export async function remove(name, id) {
  if (mongo) return models[name].findByIdAndDelete(id).lean();
  const index = state[name].findIndex(x => x._id === id);
  if (index < 0) return null;
  const [record] = state[name].splice(index, 1); await persist(); return record;
}
