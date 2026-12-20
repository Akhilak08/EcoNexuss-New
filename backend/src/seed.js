import * as db from './data.js';
export const categories = ['Garbage accumulation','Plastic pollution','Water leakage','Drainage problems','Road damage','Air pollution','Water pollution','Broken streetlights','Illegal dumping','Other civic issues'];
export const statuses = ['Pending','Submitted','Under Review','Assigned','In Progress','Resolved','Rejected'];
export async function seed() {
  if ((await db.all('users')).length) return;
  await db.add('users', { _id:'alex', name:'Local workspace', neighbourhood:'', city:'', points:0, badges:[] });
}
