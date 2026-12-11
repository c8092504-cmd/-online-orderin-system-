import 'dotenv/config';
import express from 'express';
import http from 'http';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Server } from 'socket.io';
import path from 'path';
import { fileURLToPath } from 'url';
import api, { attachIO } from './routes/api.js';
import { Admin, Category, Product, Settings } from './models/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadsDir = path.resolve(process.env.UPLOAD_DIR || path.resolve(__dirname, '../uploads'));
const app = express();
const server = http.createServer(app);
const port = Number(process.env.PORT || 5000);
// Accept both names used by existing local and hosted configurations.
const mongoUri = process.env.MONGO_URI || process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/sip_tea';
const configuredOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',').map(origin => origin.trim()).filter(Boolean);
const allowedOrigins = new Set(configuredOrigins);
const isLocalClient = origin => {
  try {
    const url = new URL(origin);
    return ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  } catch {
    return false;
  }
};
const corsOptions = {
  origin(origin, callback) {
    const localDevOrigin = process.env.NODE_ENV !== 'production' && origin && isLocalClient(origin);
    callback(null, !origin || allowedOrigins.has(origin) || localDevOrigin);
  },
  methods: ['GET', 'POST', 'PATCH', 'DELETE'],
};

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535.');
}
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32 || process.env.JWT_SECRET.toLowerCase().includes('replace-with')) {
  throw new Error('Set a unique JWT_SECRET of at least 32 characters in server/.env before starting SIP TEA.');
}
if (process.env.NODE_ENV === 'production' && !process.env.MONGO_URI && !process.env.MONGODB_URI) {
  throw new Error('MONGO_URI (or MONGODB_URI) must be configured for production.');
}

global.mongoReady = false;
global.mongoSeeded = false;

const io = new Server(server, { cors: corsOptions });
io.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) return next();
  try {
    socket.data.admin = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    next(new Error('Unauthorized socket connection.'));
  }
});
io.on('connection', socket => {
  if (socket.data.admin) socket.join('admins');
});
attachIO((event, data) => {
  if (event.startsWith('order:') || event.startsWith('admin:')) io.to('admins').emit(event, data);
  else io.emit(event);
});

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' }, contentSecurityPolicy: false }));
app.use(cors(corsOptions));
app.use(express.json({ limit: '1mb' }));
app.use(morgan('dev'));
app.use('/uploads', express.static(uploadsDir));
app.use('/api', rateLimit({ windowMs: 15 * 60 * 1000, limit: 500, standardHeaders: true, legacyHeaders: false }));
app.use('/api', (req, res, next) => {
  if (req.path === '/health') return next();
  if (mongoose.connection.readyState !== 1 || !global.mongoSeeded) {
    return res.status(503).json({ message: 'SIP TEA database is not ready yet. Check MongoDB and MONGO_URI.' });
  }
  next();
});
app.use('/api', api);
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err.code === 'LIMIT_FILE_SIZE' ? 413 : err.status || (err.name === 'ValidationError' || err.name === 'CastError' ? 400 : 500);
  const message = err.code === 'LIMIT_FILE_SIZE'
    ? 'Image must be 5MB or smaller.'
    : status === 500 ? 'SIP TEA could not complete the request.' : (err.message || 'Invalid request.');
  if (status >= 500) console.error('[API error]', err.message);
  res.status(status).json({ message });
});

async function seed() {
  let admin = await Admin.findOne();
  if (!admin) {
    if (!process.env.ADMIN_PASSWORD || process.env.ADMIN_PASSWORD.length < 12) {
      throw new Error('First startup requires ADMIN_PASSWORD in server/.env (minimum 12 characters).');
    }
    admin = await Admin.create({
      name: process.env.ADMIN_NAME || 'SIP TEA Admin',
      username: process.env.ADMIN_USERNAME || 'admin',
      email: process.env.ADMIN_EMAIL || 'admin@siptea.local',
      passwordHash: await bcrypt.hash(process.env.ADMIN_PASSWORD, 12),
    });
    console.log('Initial admin created:', admin.username);
  }

  let settings = await Settings.findOne({ key: 'main' });
  if (!settings) settings = await Settings.create({ key: 'main', whatsappNumber: process.env.WHATSAPP_NUMBER || '' });

  const categoryDefinitions = [
    ['Fruit Tea Series', 'Bright and refreshing fruit teas.'],
    ['Mojito Series', 'Cool, sparkling and minty drinks.'],
    ['Coffee Series', 'Coffee and latte selections.'],
    ['Premium Specials', 'Special SIP TEA menu selections.'],
    ['Milk Tea Series', 'SIP TEA milk tea selections.'],
  ];
  for (let index = 0; index < categoryDefinitions.length; index++) {
    const [name, description] = categoryDefinitions[index];
    await Category.updateOne(
      { name },
      { $setOnInsert: { name, description, slug: name.toLowerCase().replaceAll(' ', '-'), sortOrder: index } },
      { upsert: true },
    );
  }

  const categories = await Category.find();
  const categoryByName = new Map(categories.map(category => [category.name, category._id]));
  const menu = [
    ['Mango Ice Tea', 'Fruit Tea Series', 'mango-fruit-tea.jpg'],
    ['Strawberry Ice Tea', 'Fruit Tea Series', 'strawberry-milk-tea.jpg'],
    ['Jasmine Lemon Tea', 'Fruit Tea Series', 'jasmine-lemon-tea.jpg'],
    ['Passion Fruit Ice Tea', 'Fruit Tea Series', 'passion-fruit-ice-tea.jpg'],
    ['Blue Ocean Mojito', 'Mojito Series', 'blue-ocean-mojito.jpg'],
    ['Strawberry Mojito', 'Mojito Series', 'strawberry-mojito.jpg'],
    ['Mint Lemon Mojito', 'Mojito Series', 'mint-lemon-mojito.jpg'],
    ['Iced Spanish Latte', 'Coffee Series', 'iced-spanish-latte.jpg'],
    ['Iced Caramel Latte', 'Coffee Series', 'iced-caramel-latte.jpg'],
    ['Iced Americano', 'Coffee Series', 'iced-americano.jpg'],
    ['Mango Pomelo Sago', 'Premium Specials', 'mango-pomelo-sago.jpg'],
    ['Brown Sugar Pearl Milk Tea', 'Milk Tea Series', 'brown-sugar-boba.jpg'],
    ['Classic Pearl Milk Tea', 'Milk Tea Series', 'drink-classic-milk.jpg'],
    ['Taro Milk Tea', 'Milk Tea Series', 'taro-boba.jpg'],
    ['Oreo Cream Milk Tea', 'Milk Tea Series', 'drink-oreo.jpg'],
    ['Matcha Milk Tea', 'Milk Tea Series', 'matcha-milk-tea.jpg'],
    ['Thai Milk Tea', 'Milk Tea Series', 'thai-milk-tea.jpg'],
    ['Chocolate Milk Tea', 'Milk Tea Series', 'chocolate-milk-tea.jpg'],
    ['Honeydew Milk Tea', 'Milk Tea Series', 'honeydew-milk-tea.jpg'],
    ['Salted Caramel Milk Tea', 'Milk Tea Series', 'drink-brown-sugar.jpg'],
    ['Strawberry Cheesecake Smoothie', 'Premium Specials', 'strawberry-cheesecake-smoothie.jpg'],
    ['Mango Pineapple Smoothie', 'Fruit Tea Series', 'mango-pineapple-smoothie.jpg'],
    ['Blueberry Lemon Tea', 'Fruit Tea Series', 'blueberry-lemon-tea.jpg'],
    ['Watermelon Mint Tea', 'Fruit Tea Series', 'watermelon-mint-tea.jpg'],
    ['Peach Green Tea', 'Fruit Tea Series', 'peach-green-tea.jpg'],
    ['Pineapple Coconut Tea', 'Fruit Tea Series', 'pineapple-coconut-tea.jpg'],
    ['Lychee Rose Tea', 'Fruit Tea Series', 'lychee-rose-tea.jpg'],
    ['Guava Passion Fruit Tea', 'Fruit Tea Series', 'guava-passion-fruit-tea.jpg'],
    ['Watermelon Mojito', 'Mojito Series', 'watermelon-mojito.jpg'],
    ['Passionfruit Mojito', 'Mojito Series', 'passionfruit-mojito.jpg'],
  ];

  for (const [name, categoryName, imageName] of menu) {
    const category = categoryByName.get(categoryName);
    if (!category) throw new Error('Missing default menu category: ' + categoryName);
    if (await Product.exists({ name })) continue;
    await Product.create({
      name,
      description: 'Discover ' + name + ", part of SIP TEA's " + categoryName + ' collection.',
      category,
      prices: { small: 0, medium: 0, large: 0 },
      available: false,
      active: true,
      stockQuantity: null,
      image: '/images/menu-products/' + imageName,
      addons: [],
      featured: false,
    });
  }
}
server.on('error', error => {
  console.error('[Server error]', error.message);
});
server.listen(port, () => {
  console.log(`SIP TEA API listening on ${port}`);
  connectDatabase();
});

let retryTimer;
async function connectDatabase() {
  try {
    if (mongoose.connection.readyState !== 1) {
      await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
    }
    global.mongoReady = true;
    await seed();
    global.mongoSeeded = true;
    console.log('MongoDB connected and SIP TEA data initialized.');
  } catch (error) {
    global.mongoReady = false;
    global.mongoSeeded = false;
    console.error('[MongoDB startup]', error.message);
    if (mongoose.connection.readyState !== 1 || !global.mongoSeeded) {
      clearTimeout(retryTimer);
      retryTimer = setTimeout(connectDatabase, 10000);
      retryTimer.unref?.();
    }
  }
}

mongoose.connection.on('disconnected', () => {
  global.mongoReady = false;
  global.mongoSeeded = false;
});
