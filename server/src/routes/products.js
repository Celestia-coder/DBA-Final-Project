// Drinks, their recipes, and the "how many cups" calculators.
import { Router } from 'express';
import { run } from '../db.js';
import { ok, handler, int } from '../http.js';

const router = Router();

// GET /api/products  (each drink with the cups it can still make)
router.get('/products', handler(async (req, res) => {
  const { rows, sql } = await run(
    `SELECT p.product_id, p.product_name, p.description, c.cups_remaining, c.limiting_ingredient
     FROM product p
     LEFT JOIN v_cups_remaining c ON c.product_id = p.product_id
     ORDER BY p.product_id`);
  ok(res, rows, sql);
}));

// GET /api/products/:id/recipe
router.get('/products/:id/recipe', handler(async (req, res) => {
  const { rows, sql } = await run(
    'SELECT * FROM v_recipe_details WHERE product_id = ? ORDER BY item_name', [req.params.id]);
  ok(res, rows, sql);
}));

// GET /api/cups/ingredients  (ingredients that appear in at least one recipe)
router.get('/cups/ingredients', handler(async (req, res) => {
  const { rows, sql } = await run(
    `SELECT DISTINCT i.item_id, i.item_name, u.abbreviation AS unit
     FROM recipe_ingredient ri
     JOIN inventory_item i ON i.item_id = ri.item_id
     JOIN unit u ON u.unit_id = i.unit_id
     ORDER BY i.item_name`);
  ok(res, rows, sql);
}));

// GET /api/cups/from-ingredient?itemId=&amount=   "how many cups from X ml of milk?"
router.get('/cups/from-ingredient', handler(async (req, res) => {
  const itemId = int(req.query.itemId, 'itemId');
  const amount = int(req.query.amount, 'amount');
  const { rows, sql } = await run(
    `SELECT p.product_name, ri.quantity_required, FLOOR(? / ri.quantity_required) AS cups
     FROM recipe_ingredient ri
     JOIN product p ON p.product_id = ri.product_id
     WHERE ri.item_id = ?
     ORDER BY cups DESC, p.product_name`, [amount, itemId]);
  ok(res, rows, sql);
}));

// GET /api/cups/needed?productId=&cups=   "what do we need for N cups?"
router.get('/cups/needed', handler(async (req, res) => {
  const productId = int(req.query.productId, 'productId');
  const cups = int(req.query.cups, 'cups');
  const { rows, sql } = await run(
    `SELECT i.item_name, u.abbreviation AS unit, ri.quantity_required,
            ri.quantity_required * ? AS needed, i.quantity AS in_stock,
            GREATEST(0, ri.quantity_required * ? - i.quantity) AS short_by,
            CASE WHEN i.quantity >= ri.quantity_required * ? THEN 'ENOUGH' ELSE 'NOT ENOUGH' END AS enough
     FROM recipe_ingredient ri
     JOIN inventory_item i ON i.item_id = ri.item_id
     JOIN unit u ON u.unit_id = i.unit_id
     WHERE ri.product_id = ?
     ORDER BY i.item_name`, [cups, cups, cups, productId]);
  ok(res, rows, sql);
}));

export default router;
