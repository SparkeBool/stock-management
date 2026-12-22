import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import path from 'path';
import { existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { Administrator, Session, Product, StockTransaction, AuditLog } from './models.js';

const app = express();
const isProduction = process.env.NODE_ENV === 'production';
const port = Number(process.env.PORT || 5000);
const origin = (process.env.FRONTEND_ORIGIN || 'http://localhost:5173').trim().replace(/\/+$/, '');
const sessionDuration = 5 * 60 * 1000;
const cookieName = 'rao_session';

app.use(helmet());
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());
app.use(cors({ origin, credentials: true }));

const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false });

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

async function createSession(adminId) {
  const token = crypto.randomBytes(32).toString('hex');
  await Session.create({ administratorId: adminId, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + sessionDuration) });
  return token;
}

function setSessionCookie(res, token) {
  res.cookie(cookieName, token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    maxAge: sessionDuration,
    path: '/'
  });
}

async function auth(req, res, next) {
  const token = req.cookies[cookieName];
  if (!token) return res.status(401).json({ message: 'Authentication required.' });
  const session = await Session.findOne({ tokenHash: hashToken(token), expiresAt: { $gt: new Date() } });
  if (!session) return res.status(401).json({ message: 'Session expired. Please log in again.' });
  const admin = await Administrator.findById(session.administratorId).select('-passwordHash');
  if (!admin) return res.status(401).json({ message: 'Authentication required.' });
  req.admin = admin;
  req.session = session;
  next();
}

function refreshSession(req, res) {
  req.session.expiresAt = new Date(Date.now() + sessionDuration);
  req.session.save();
  setSessionCookie(res, req.cookies[cookieName]);
}

function quantity(value, label = 'Quantity') {
  const number = Number(value);
  if (!Number.isInteger(number) || number < 0) throw new Error(`${label} must be a whole number of 0 or more.`);
  return number;
}

function price(value) {
  if (value === '' || value == null) return null;
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0) throw new Error('Price must be 0 or more.');
  return number;
}

app.get('/api/auth/status', async (req, res) => {
  const count = await Administrator.countDocuments();
  res.json({ setupRequired: count === 0 });
});

app.post('/api/auth/setup', async (req, res, next) => {
  try {
    if (await Administrator.countDocuments()) return res.status(403).json({ message: 'Initial setup has already been completed.' });
    if (process.env.SETUP_TOKEN && req.body.setupToken !== process.env.SETUP_TOKEN) return res.status(403).json({ message: 'Invalid setup token.' });
    const username = String(req.body.username || '').trim().toLowerCase();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    if (!username || password.length < 8) return res.status(400).json({ message: 'Username is required and password must be at least 8 characters.' });
    const passwordHash = await bcrypt.hash(password, 12);
    const admin = await Administrator.create({ username, email, passwordHash });
    const token = await createSession(admin._id);
    setSessionCookie(res, token);
    res.status(201).json({ user: { id: admin._id, username: admin.username, email: admin.email } });
  } catch (error) { next(error); }
});

app.post('/api/auth/login', loginLimiter, async (req, res, next) => {
  try {
    const username = String(req.body.username || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const admin = await Administrator.findOne({ username });
    if (!admin || !(await bcrypt.compare(password, admin.passwordHash))) return res.status(401).json({ message: 'Incorrect username or password.' });
    const token = await createSession(admin._id);
    setSessionCookie(res, token);
    res.json({ user: { id: admin._id, username: admin.username, email: admin.email } });
  } catch (error) { next(error); }
});

app.post('/api/auth/logout', auth, async (req, res) => {
  await Session.deleteOne({ _id: req.session._id });
  res.clearCookie(cookieName, { path: '/' });
  res.json({ message: 'Logged out.' });
});

app.get('/api/auth/me', auth, (req, res) => {
  refreshSession(req, res);
  res.json({ user: req.admin });
});

app.post('/api/auth/change-password', auth, async (req, res, next) => {
  try {
    const currentPassword = String(req.body.currentPassword || '');
    const newPassword = String(req.body.newPassword || '');
    if (newPassword.length < 8) return res.status(400).json({ message: 'New password must be at least 8 characters.' });
    const admin = await Administrator.findById(req.admin._id);
    if (!(await bcrypt.compare(currentPassword, admin.passwordHash))) return res.status(400).json({ message: 'Current password is incorrect.' });
    admin.passwordHash = await bcrypt.hash(newPassword, 12);
    await admin.save();
    await AuditLog.create({
      action: 'password-changed',
      subject: 'Administrator account',
      details: 'Password changed successfully.',
      actor: admin.username
    });
    await Session.deleteMany({ administratorId: admin._id });
    res.clearCookie(cookieName, { path: '/' });
    res.json({ message: 'Password changed. Please log in again.' });
  } catch (error) { next(error); }
});

app.use('/api', auth);

app.get('/api/products', async (req, res) => {
  const search = String(req.query.search || '').trim();
  const filter = { isArchived: false };
  if (search) filter.name = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  const products = await Product.find(filter).sort({ createdAt: -1 });
  res.json(products);
});

app.get('/api/products/archived', async (req, res) => {
  const products = await Product.find({ isArchived: true }).sort({ updatedAt: -1 });
  res.json(products);
});

app.post('/api/products', async (req, res, next) => {
  try {
    const name = String(req.body.name || '').trim();
    if (!name) return res.status(400).json({ message: 'Item name is required.' });
    const opening = quantity(req.body.openingStock, 'Opening stock');
    const sellingPrice = price(req.body.price);
    const existing = await Product.findOne({ name: { $regex: `^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' }, isArchived: false });
    if (existing) return res.status(409).json({ message: 'A product with this name already exists.' });
    const product = await Product.create({ name, openingStock: opening, sellingPrice, receiptNumber: String(req.body.receiptNumber || '').trim(), currentStock: opening });
    await StockTransaction.create({ productId: product._id, productNameSnapshot: name, type: 'opening', quantity: opening, unitPrice: sellingPrice, receiptNumber: product.receiptNumber });
    await AuditLog.create({
      action: 'item-created',
      subject: name,
      details: `Created item with opening stock ${opening}.`,
      actor: req.admin.username
    });
    refreshSession(req, res);
    res.status(201).json(product);
  } catch (error) { next(error); }
});

app.put('/api/products/:id', async (req, res, next) => {
  try {
    const name = String(req.body.name || '').trim();
    if (!name) return res.status(400).json({ message: 'Item name is required.' });
    const opening = quantity(req.body.openingStock, 'Opening stock');
    const sellingPrice = price(req.body.price);
    const product = await Product.findOne({ _id: req.params.id, isArchived: false });
    if (!product) return res.status(404).json({ message: 'Product not found.' });
    const difference = opening - product.openingStock;
    const adjusted = product.currentStock + difference;
    const receiptNumber = String(req.body.receiptNumber || '').trim();
    const changes = [];
    if (name !== product.name) changes.push(`name from "${product.name}" to "${name}"`);
    if (difference !== 0) changes.push(`opening stock by ${difference > 0 ? '+' : ''}${difference}`);
    if (sellingPrice !== product.sellingPrice) changes.push(`price from ${product.sellingPrice ?? 'none'} to ${sellingPrice ?? 'none'}`);
    if (receiptNumber !== product.receiptNumber) changes.push(`receipt number changed`);
    if (adjusted < 0) return res.status(400).json({ message: 'Opening stock correction would create negative inventory.' });
    if (difference !== 0) {
      await StockTransaction.create({ productId: product._id, productNameSnapshot: name, type: 'adjustment', quantity: difference, unitPrice: sellingPrice, receiptNumber: String(req.body.receiptNumber || '').trim(), notes: 'Opening stock correction' });
    }
    const updated = await Product.findByIdAndUpdate(req.params.id, {
      $set: { name, openingStock: opening, currentStock: adjusted, sellingPrice, receiptNumber }
    }, { new: true, runValidators: true });
    await AuditLog.create({
      action: 'item-edited',
      subject: name,
      details: changes.length ? `Updated ${changes.join('; ')}.` : 'Item details reviewed with no changes.',
      actor: req.admin.username
    });
    refreshSession(req, res);
    res.json(updated);
  } catch (error) { next(error); }
});

app.delete('/api/products/:id', async (req, res, next) => {
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, { isArchived: true }, { new: true });
    if (!product) return res.status(404).json({ message: 'Product not found.' });
    await AuditLog.create({
      action: 'item-archived',
      subject: product.name,
      details: 'Item archived; transaction history preserved.',
      actor: req.admin.username
    });
    refreshSession(req, res);
    res.json({ message: 'Product archived.' });
  } catch (error) { next(error); }
});

app.post('/api/products/:id/restore', async (req, res, next) => {
  try {
    const product = await Product.findOne({ _id: req.params.id, isArchived: true });
    if (!product) return res.status(404).json({ message: 'Archived item not found.' });
    const duplicate = await Product.findOne({
      _id: { $ne: product._id },
      name: { $regex: `^${product.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' },
      isArchived: false
    });
    if (duplicate) return res.status(409).json({ message: 'An active item with this name already exists.' });
    product.isArchived = false;
    await product.save();
    await AuditLog.create({
      action: 'item-restored',
      subject: product.name,
      details: 'Archived item restored.',
      actor: req.admin.username
    });
    refreshSession(req, res);
    res.json(product);
  } catch (error) { next(error); }
});

app.post('/api/stock/add', async (req, res, next) => {
  try {
    const amount = quantity(req.body.quantity, 'Quantity received');
    if (amount === 0) throw new Error('Quantity received must be greater than 0.');
    const existing = await Product.findOne({ _id: req.body.productId, isArchived: false });
    if (!existing) return res.status(404).json({ message: 'Product not found.' });
    const nextPrice = req.body.price === undefined || req.body.price === '' ? existing.sellingPrice : price(req.body.price);
    const updated = await Product.findOneAndUpdate(
      { _id: req.body.productId, isArchived: false },
      { $inc: { totalNewStock: amount, currentStock: amount }, $set: { sellingPrice: nextPrice } },
      { new: true, runValidators: true }
    );
    await StockTransaction.create({ productId: existing._id, productNameSnapshot: existing.name, type: 'stock-in', quantity: amount, unitPrice: nextPrice, receiptNumber: String(req.body.receiptNumber || '').trim(), transactionDate: req.body.date ? new Date(req.body.date) : new Date() });
    refreshSession(req, res);
    res.json(updated);
  } catch (error) { next(error); }
});

app.post('/api/stock/sale', async (req, res, next) => {
  try {
    const amount = quantity(req.body.quantity, 'Quantity sold');
    if (amount === 0) throw new Error('Quantity sold must be greater than 0.');
    const existing = await Product.findOne({ _id: req.body.productId, isArchived: false });
    if (!existing) return res.status(404).json({ message: 'Product not found.' });
    if (amount > existing.currentStock) return res.status(400).json({ message: `Insufficient stock. Only ${existing.currentStock} units available.` });
    const unitPrice = req.body.price === undefined || req.body.price === '' ? existing.sellingPrice : price(req.body.price);
    const updated = await Product.findOneAndUpdate(
      { _id: req.body.productId, isArchived: false, currentStock: { $gte: amount } },
      { $inc: { totalSales: amount, currentStock: -amount } },
      { new: true, runValidators: true }
    );
    if (!updated) return res.status(400).json({ message: 'Insufficient stock or stock changed during the operation.' });
    await StockTransaction.create({ productId: existing._id, productNameSnapshot: existing.name, type: 'sale', quantity: amount, unitPrice, receiptNumber: String(req.body.receiptNumber || '').trim(), transactionDate: req.body.date ? new Date(req.body.date) : new Date() });
    refreshSession(req, res);
    res.json(updated);
  } catch (error) { next(error); }
});

app.get('/api/stock/transactions', async (req, res) => {
  const [transactions, auditLogs] = await Promise.all([
    StockTransaction.find().sort({ transactionDate: -1, createdAt: -1 }).limit(500).lean(),
    AuditLog.find().sort({ eventDate: -1, createdAt: -1 }).limit(500).lean()
  ]);
  const auditEntries = auditLogs.map((entry) => ({
    _id: entry._id,
    productNameSnapshot: entry.subject,
    type: entry.action,
    quantity: null,
    transactionDate: entry.eventDate,
    details: entry.details,
    actor: entry.actor,
    isAudit: true
  }));
  res.json([...transactions, ...auditEntries].sort((a, b) =>
    new Date(b.transactionDate).getTime() - new Date(a.transactionDate).getTime()
  ).slice(0, 500));
});

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientDist = path.join(__dirname, '../../client/dist');
const hasClientDist = existsSync(clientDist);
if (isProduction && hasClientDist) {
  app.use(express.static(clientDist));
  app.get('*', (req, res) => res.sendFile(path.join(clientDist, 'index.html')));
} else {
  app.get('/', (req, res) => res.json({ status: 'ok', service: 'RAO-TECH API' }));
}

app.use((error, req, res, next) => {
  console.error(error);
  if (error.status) return res.status(error.status).json({ message: error.message });
  if (error.name === 'ValidationError') return res.status(400).json({ message: 'Invalid data provided.' });
  res.status(500).json({ message: 'Unable to complete the request.' });
});

mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/rao-tech-stock').then(() => {
  app.listen(port, () => console.log(`RAO-TECH API running on http://localhost:${port}`));
}).catch((error) => {
  console.error('MongoDB connection failed:', error.message);
  process.exit(1);
});
