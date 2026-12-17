import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import 'dotenv/config';

import lookups from './routes/lookups.js';
import items from './routes/items.js';
import stock from './routes/stock.js';
import reports from './routes/reports.js';
import products from './routes/products.js';
import { pool } from './db.js';

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ ok: true, data: { database: process.env.DB_NAME || 'brewlevard' } });
  } catch (err) {
    res.status(500).json({ ok: false, error: { code: err.errno || 0, message: `Cannot reach the database: ${err.message}` } });
  }
});

app.use('/api', lookups, items, stock, reports, products);

app.use('/api', (req, res) => {
  res.status(404).json({ ok: false, error: { code: 404, message: 'Unknown API route.' } });
});

// Optional: serve the built React app (client/dist) from the same server.
const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get('*', (req, res) => res.sendFile(path.join(dist, 'index.html')));
}

// Error handler: turns MySQL errors into the standard { ok:false, error } shape.
const STATUS = { 1644: 400, 3819: 400, 4025: 400, 1048: 400, 1452: 400, 1062: 409, 1451: 409 };
app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
  const code = err.errno || 0;
  const status = err.status || STATUS[code] || 500;
  let message = err.sqlMessage || err.message;
  let hint = err.hint;
  if (code === 1062) message = 'An item with this name already exists.';
  if (code === 1451) hint = 'This item has stock history. Discontinue it instead of deleting it.';
  if (code === 3819 || code === 4025) hint = 'The value breaks a rule of the table (for example a negative quantity).';
  if (code === 1452) message = 'A related record (category, unit or item) does not exist.';
  if (status === 500) console.error(err);
  res.status(status).json({ ok: false, error: { code, message, hint }, sql: err.sqlText });
});

const port = Number(process.env.PORT || 4000);
app.listen(port, () => console.log(`Brewlevard API running on http://localhost:${port}`));
