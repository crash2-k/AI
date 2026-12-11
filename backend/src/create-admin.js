import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDatabase } from './config/database.js';
import { User } from './models/index.js';

const name = process.env.ADMIN_NAME?.trim();
const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;
if (!name || name.length < 2 || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password || password.length < 14) {
  throw new Error('Set ADMIN_NAME, ADMIN_EMAIL, and a unique ADMIN_PASSWORD of at least 14 characters for this one-time command.');
}
await connectDatabase();
try {
  const existing = await User.findOne({ email });
  if (existing) throw new Error('That account already exists; use the admin user-management screen instead.');
  const user = new User({ name, email, role: 'admin', status: 'active' });
  await user.setPassword(password);
  await user.save();
  console.info(`Administrator provisioned: ${email}`);
} finally {
  await mongoose.disconnect();
}

