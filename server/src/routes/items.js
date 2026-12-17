// Items: create, read, update details, discontinue, delete.
// Quantities are never edited here: they only change through sp_stock_in / sp_stock_out.
import { Router } from 'express';
import { run } from '../db.js';
import { ok, handler, HttpError, int, orNull, where } from '../http.js';

const router = Router();

// GET /api/items?category=&status=&stockStatus=&q=
router.get('/items', handler(async (req, res) => {
  const { category, status, stockStatus, q } = req.query;
  const w = where([
    ['category_name = ?', category],
    ['status = ?', status],
    ['stock_status = ?', stockStatus],
    ['item_name LIKE ?', q ? `%${q}%` : undefined],
  ]);
  const { rows, sql } = await run(
    `SELECT * FROM v_current_stock${w.clause} ORDER BY category_name, item_name`, w.params);
  ok(res, rows, sql);
}));

// GET /api/items/:id  (one item, with the ids the edit form needs)
router.get('/items/:id', handler(async (req, res) => {
  const { rows, sql } = await run(
    `SELECT i.item_id, i.item_name, i.description, i.category_id, i.unit_id,
            i.quantity, i.minimum_stock_level, i.status,
            v.category_name, v.unit, v.unit_name, v.quantity_display, v.stock_status
     FROM inventory_item i
     JOIN v_current_stock v ON v.item_id = i.item_id
     WHERE i.item_id = ?`, [req.params.id]);
  if (!rows.length) throw new HttpError(404, 'Item not found.');
  ok(res, rows[0], sql);
}));

// GET /api/items/:id/batches
router.get('/items/:id/batches', handler(async (req, res) => {
  const { rows, sql } = await run(
    'SELECT * FROM v_batch_inventory WHERE item_id = ? ORDER BY batch_id', [req.params.id]);
  ok(res, rows, sql);
}));

// POST /api/items  { categoryId, unitId, itemName, description, minimumStockLevel }
router.post('/items', handler(async (req, res) => {
  const b = req.body;
  const itemName = (b.itemName || '').trim();
  if (!itemName) throw new HttpError(400, 'Item name is required.');
  const { rows, sql } = await run(
    `INSERT INTO inventory_item (category_id, unit_id, item_name, description, minimum_stock_level)
     VALUES (?, ?, ?, ?, ?)`,
    [int(b.categoryId, 'categoryId'), int(b.unitId, 'unitId'), itemName,
     orNull(b.description), int(b.minimumStockLevel ?? 0, 'minimumStockLevel')]);
  res.status(201);
  ok(res, { itemId: rows.insertId }, sql);
}));

// PUT /api/items/:id  { itemName, description, categoryId, minimumStockLevel }  (unit is not editable)
router.put('/items/:id', handler(async (req, res) => {
  const b = req.body;
  const itemName = (b.itemName || '').trim();
  if (!itemName) throw new HttpError(400, 'Item name is required.');
  const { rows, sql } = await run(
    `UPDATE inventory_item
     SET item_name = ?, description = ?, category_id = ?, minimum_stock_level = ?
     WHERE item_id = ?`,
    [itemName, orNull(b.description), int(b.categoryId, 'categoryId'),
     int(b.minimumStockLevel, 'minimumStockLevel'), req.params.id]);
  if (!rows.affectedRows) throw new HttpError(404, 'Item not found.');
  ok(res, { itemId: Number(req.params.id) }, sql);
}));

// PATCH /api/items/:id/status  { status: 'ACTIVE' | 'DISCONTINUED' }
router.patch('/items/:id/status', handler(async (req, res) => {
  const { status } = req.body;
  if (!['ACTIVE', 'DISCONTINUED'].includes(status)) {
    throw new HttpError(400, "status must be 'ACTIVE' or 'DISCONTINUED'.");
  }
  const { rows, sql } = await run(
    'UPDATE inventory_item SET status = ? WHERE item_id = ?', [status, req.params.id]);
  if (!rows.affectedRows) throw new HttpError(404, 'Item not found.');
  ok(res, { itemId: Number(req.params.id), status }, sql);
}));

// DELETE /api/items/:id  (only works for an item with no batches, transactions or recipes)
router.delete('/items/:id', handler(async (req, res) => {
  const { rows, sql } = await run('DELETE FROM inventory_item WHERE item_id = ?', [req.params.id]);
  if (!rows.affectedRows) throw new HttpError(404, 'Item not found.');
  ok(res, { deleted: Number(req.params.id) }, sql);
}));

export default router;
