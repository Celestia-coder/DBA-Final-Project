// Read-only reports: each endpoint reads one of the views from 03_views.sql.
import { Router } from 'express';
import { run } from '../db.js';
import { ok, handler, where } from '../http.js';

const router = Router();

const simple = (path, sqlText) =>
  router.get(path, handler(async (req, res) => {
    const { rows, sql } = await run(sqlText);
    ok(res, rows, sql);
  }));

simple('/reports/low-stock', 'SELECT * FROM v_low_stock');
simple('/reports/restock', 'SELECT * FROM v_restock_forecast');
simple('/reports/expiring', 'SELECT * FROM v_expiring_batches');
simple('/reports/cups', 'SELECT * FROM v_cups_remaining');

router.get('/reports/dashboard', handler(async (req, res) => {
  const { rows, sql } = await run('SELECT * FROM v_dashboard');
  ok(res, rows[0], sql);
}));

// GET /api/reports/batches?status=ACTIVE|EXPIRING SOON|EXPIRED|DEPLETED
router.get('/reports/batches', handler(async (req, res) => {
  const w = where([['batch_status = ?', req.query.status]]);
  const { rows, sql } = await run(`SELECT * FROM v_batch_inventory${w.clause} ORDER BY batch_id`, w.params);
  ok(res, rows, sql);
}));

// GET /api/reports/history?itemId=&type=&reason=&from=&to=&limit=
router.get('/reports/history', handler(async (req, res) => {
  const { itemId, type, reason, from, to } = req.query;
  const limit = Math.min(Number(req.query.limit) || 200, 1000);
  const w = where([
    ['item_id = ?', itemId],
    ['transaction_type = ?', type],
    ['reason = ?', reason],
    ['transaction_date >= ?', from ? `${from} 00:00:00` : undefined],
    ['transaction_date <= ?', to ? `${to} 23:59:59` : undefined],
  ]);
  const { rows, sql } = await run(
    `SELECT * FROM v_stock_history${w.clause} ORDER BY transaction_date DESC, transaction_id DESC LIMIT ?`,
    [...w.params, limit]);
  ok(res, rows, sql);
}));

// GET /api/reports/integrity  -> empty list means every item total equals its batch total
router.get('/reports/integrity', handler(async (req, res) => {
  const { rows, sql } = await run(
    `SELECT i.item_id, i.item_name, i.quantity, COALESCE(SUM(b.quantity_remaining), 0) AS batch_total
     FROM inventory_item i LEFT JOIN stock_batch b ON b.item_id = i.item_id
     GROUP BY i.item_id, i.item_name, i.quantity
     HAVING i.quantity <> COALESCE(SUM(b.quantity_remaining), 0)`);
  ok(res, rows, sql);
}));

export default router;
