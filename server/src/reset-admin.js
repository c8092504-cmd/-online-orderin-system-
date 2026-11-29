import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { Admin } from './models/index.js';

const username=process.env.ADMIN_RESET_USERNAME;
const password=process.env.ADMIN_RESET_PASSWORD;
if(!process.env.MONGODB_URI) throw new Error('Set MONGODB_URI in server/.env before resetting the admin.');
if(!username||!password||password.length<12) throw new Error('Set ADMIN_RESET_USERNAME and a strong ADMIN_RESET_PASSWORD (at least 12 characters) in server/.env.');
try {
  await mongoose.connect(process.env.MONGODB_URI);
  const admin=await Admin.findOne({username});
  if(!admin) throw new Error(`Admin username "${username}" was not found. Check ADMIN_RESET_USERNAME.`);
  admin.passwordHash=await bcrypt.hash(password,12);
  await admin.save();
  console.log(`Password reset successfully for admin "${username}".`);
} finally { await mongoose.disconnect(); }
