import { Router } from 'express';
import { run } from '../db.js';
import { ok, handler } from '../http.js';

const router = Router();

router.get('/categories', handler(async (req, res) => {
  const { rows, sql } = await run('SELECT * FROM category ORDER BY category_name');
  ok(res, rows, sql);
}));

router.get('/units', handler(async (req, res) => {
  const { rows, sql } = await run('SELECT * FROM unit ORDER BY unit_id');
  ok(res, rows, sql);
}));

export default router;
