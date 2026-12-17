// Stock in / stock out. All the rules (FEFO, rollback, discontinued items) live in the stored procedures.
import { Router } from 'express';
import { run } from '../db.js';
import { ok, handler, int, orNull } from '../http.js';

const router = Router();

// POST /api/stock/in  { itemId, quantity, expirationDate, reason, remarks }
router.post('/stock/in', handler(async (req, res) => {
  const b = req.body;
  const { rows, sql } = await run('CALL sp_stock_in(?, ?, ?, ?, ?)', [
    int(b.itemId, 'itemId'), int(b.quantity, 'quantity'),
    orNull(b.expirationDate), b.reason || null, orNull(b.remarks),
  ]);
  ok(res, rows[0], sql); // a CALL returns [resultSet, info]
}));

// POST /api/stock/out  { itemId, quantity, reason, remarks }
router.post('/stock/out', handler(async (req, res) => {
  const b = req.body;
  const { rows, sql } = await run('CALL sp_stock_out(?, ?, ?, ?)', [
    int(b.itemId, 'itemId'), int(b.quantity, 'quantity'),
    b.reason || null, orNull(b.remarks),
  ]);
  ok(res, rows[0], sql);
}));

export default router;
