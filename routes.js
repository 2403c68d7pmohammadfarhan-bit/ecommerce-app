const r = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User, Product, Order } = require('./models');
const SECRET = process.env.JWT_SECRET || 'dev-secret';

const sign = u => jwt.sign({ id: u._id, role: u.role, name: u.name }, SECRET, { expiresIn: '7d' });
const auth = (req, res, next) => {
  try { req.user = jwt.verify((req.headers.authorization || '').replace('Bearer ', ''), SECRET); next(); }
  catch { res.status(401).json({ error: 'Please log in' }); }
};
const adminOnly = (req, res, next) => req.user.role === 'admin' ? next() : res.status(403).json({ error: 'Admin only' });
const wrap = fn => (req, res) => fn(req, res).catch(e => res.status(400).json({ error: e.code === 11000 ? 'Email already registered' : e.message }));

// ---- Auth ----
r.post('/auth/register', wrap(async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password || password.length < 6) throw new Error('Name, email and a 6+ character password are required');
  const u = await User.create({ name, email, password: await bcrypt.hash(password, 10) });
  res.json({ token: sign(u), user: { name: u.name, role: u.role } });
}));
r.post('/auth/login', wrap(async (req, res) => {
  const u = await User.findOne({ email: (req.body.email || '').toLowerCase() });
  if (!u || !(await bcrypt.compare(req.body.password || '', u.password))) return res.status(401).json({ error: 'Invalid email or password' });
  res.json({ token: sign(u), user: { name: u.name, role: u.role } });
}));

// ---- Products (public read, admin write) ----
r.get('/products', wrap(async (req, res) => {
  const q = req.query.q ? { name: new RegExp(req.query.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') } : {};
  res.json(await Product.find(q).sort('-createdAt'));
}));
r.post('/products', auth, adminOnly, wrap(async (req, res) => res.json(await Product.create(req.body))));
r.put('/products/:id', auth, adminOnly, wrap(async (req, res) =>
  res.json(await Product.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true }))));
r.delete('/products/:id', auth, adminOnly, wrap(async (req, res) => { await Product.findByIdAndDelete(req.params.id); res.json({ ok: true }); }));

// ---- Orders ----
r.post('/orders', auth, wrap(async (req, res) => {
  const { items, address } = req.body;
  if (!Array.isArray(items) || !items.length) throw new Error('Cart is empty');
  if (!address) throw new Error('Shipping address is required');
  const lines = []; let total = 0;
  for (const it of items) {
    const p = await Product.findById(it.productId);
    const qty = parseInt(it.qty);
    if (!p || !(qty > 0)) throw new Error('Invalid item in cart');
    if (p.stock < qty) throw new Error(`Only ${p.stock} left of "${p.name}"`);
    lines.push({ p, qty }); total += p.price * qty;
  }
  for (const { p, qty } of lines) { p.stock -= qty; await p.save(); }
  const order = await Order.create({
    user: req.user.id, address, total,
    items: lines.map(({ p, qty }) => ({ product: p._id, name: p.name, price: p.price, qty }))
  });
  res.json(order);
}));
r.get('/orders', auth, wrap(async (req, res) => {
  const filter = req.user.role === 'admin' ? {} : { user: req.user.id };
  res.json(await Order.find(filter).populate('user', 'name email').sort('-createdAt'));
}));
r.put('/orders/:id/status', auth, adminOnly, wrap(async (req, res) =>
  res.json(await Order.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true, runValidators: true }))));

module.exports = r;
