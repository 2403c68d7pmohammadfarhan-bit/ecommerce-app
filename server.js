require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const path = require('path');
const { User, Product } = require('./models');

const app = express();
app.use(express.json());

// Connect to MongoDB once and reuse the connection
let connecting;
async function connect() {
  if (mongoose.connection.readyState === 1) return;
  if (!connecting) {
    connecting = mongoose.connect(process.env.MONGO_URI).then(seed);
  }
  await connecting;
}

async function seed() {
  if (!(await User.exists({ role: 'admin' }))) {
    await User.create({ name: 'Admin', email: 'admin@store.com', password: await bcrypt.hash('admin123', 10), role: 'admin' });
  }
  if (!(await Product.countDocuments())) {
    await Product.insertMany([
      { name: 'Wireless Mouse', description: '2.4GHz, silent click', price: 599, stock: 25 },
      { name: 'Mechanical Keyboard', description: 'Blue switches, RGB', price: 2499, stock: 10 },
      { name: 'USB-C Hub', description: '7-in-1 adapter', price: 1299, stock: 15 }
    ]);
  }
}

app.use('/api', async (req, res, next) => {
  try { await connect(); next(); }
  catch (e) { connecting = null; res.status(500).json({ error: 'Database connection failed' }); }
});
app.use('/api', require('./routes'));
app.use(express.static(path.join(__dirname, 'public')));

// Only listen when running locally; Vercel imports the app instead
if (require.main === module) {
  app.listen(process.env.PORT || 3000, () => console.log('Running on http://localhost:' + (process.env.PORT || 3000)));
}
module.exports = app;