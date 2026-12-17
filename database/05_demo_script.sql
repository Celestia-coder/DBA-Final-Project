USE brewlevard;

-- 1. CREATE (new item): minimum stock 5,000 ml (5 L), same category as the milk
INSERT INTO inventory_item (category_id, unit_id, item_name, description, minimum_stock_level)
VALUES ((SELECT category_id FROM (SELECT category_id FROM inventory_item
                                  WHERE item_name LIKE '%Milk%' LIMIT 1) c),
        (SELECT unit_id FROM unit WHERE abbreviation = 'ml'),
        'Soy Milk', 'Dairy-free soy milk', 5000);
SET @soy = LAST_INSERT_ID();

-- 2. STOCK IN: two deliveries with different expiry dates (batch A is earlier)
CALL sp_stock_in(@soy, 5000,  DATE_ADD(CURDATE(), INTERVAL 3  DAY), 'PURCHASE', 'Delivery A - 5,000 ml (5 L), expires in 3 days');
CALL sp_stock_in(@soy, 10000, DATE_ADD(CURDATE(), INTERVAL 10 DAY), 'PURCHASE', 'Delivery B - 10,000 ml (10 L), expires in 10 days');

-- 3. READ: item total (15,000 ml = 15 L) = sum of its batches (5,000 + 10,000)
SELECT * FROM v_current_stock WHERE item_name = 'Soy Milk';
SELECT batch_id, quantity_received, quantity_remaining, expiration_date
FROM stock_batch WHERE item_id = @soy ORDER BY batch_id;

-- 4. STOCK OUT with FEFO: 7,000 ml > batch A (5,000), so 5,000 from A, then 2,000 from B
CALL sp_stock_out(@soy, 7000, 'USED', 'Morning rush');
SELECT batch_id, quantity_remaining FROM stock_batch WHERE item_id = @soy;   -- A = 0, B = 8000

-- 5. MOVEMENT HISTORY: 2 STOCK_IN rows + 2 STOCK_OUT rows (one per batch)
SELECT * FROM v_stock_history WHERE item_name = 'Soy Milk';

-- 6. UPDATE (quantity): correction is a stock-out with reason CORRECTION
CALL sp_stock_out(@soy, 1000, 'CORRECTION', 'Miscounted by 1 L');            -- item total = 7000

-- 7. REJECTED: more than we have (7,000 ml left, asking for 100,000)
CALL sp_stock_out(@soy, 100000, 'USED', 'Should fail');                       -- ERROR: insufficient stock

-- 8. DELETE (discontinue) then REJECTED: discontinued items cannot move
UPDATE inventory_item SET status = 'DISCONTINUED' WHERE item_id = @soy;
CALL sp_stock_in(@soy, 5000, NULL, 'PURCHASE', 'Should fail');                -- ERROR: DISCONTINUED
CALL sp_stock_out(@soy, 1000, 'USED', 'Should fail');                         -- ERROR: DISCONTINUED
-- (history is kept)
SELECT COUNT(*) AS history_rows_kept FROM stock_transaction WHERE item_id = @soy;   -- 5

-- 9. SEEDED DEMO CASES: the prof's scenarios, one view each
SELECT * FROM v_cups_remaining;       -- "cups from X liters" (milk: 15,000 ml / 200 ml = 75 Caffe Lattes)
SELECT * FROM v_low_stock;            -- at/below minimum, incl. the item at zero
SELECT * FROM v_expiring_batches;     -- expiring within 7 days + already expired
SELECT * FROM v_restock_forecast;     -- what to reorder
SELECT * FROM v_dashboard;            -- one-screen summary

-- 10. EXPIRED BATCHES ARE SKIPPED FOR 'USED' (use the seeded milk with an expired batch)
SELECT batch_id, quantity_remaining, expiration_date FROM stock_batch
WHERE item_id = (SELECT item_id FROM inventory_item WHERE item_name = 'Fresh Milk') ORDER BY expiration_date;
-- CALL sp_stock_out((SELECT item_id FROM inventory_item WHERE item_name = 'Fresh Milk'), 200, 'USED', 'Live demo');
-- -> takes from the earliest NON-expired batch; use reason 'EXPIRED' to write off the expired one.

-- 11. INTEGRITY: item.quantity must equal its batch total (expect 0 rows)
SELECT i.item_id, i.item_name, i.quantity, COALESCE(SUM(b.quantity_remaining), 0) AS batch_total
FROM inventory_item i LEFT JOIN stock_batch b ON b.item_id = i.item_id
GROUP BY i.item_id, i.item_name, i.quantity
HAVING i.quantity <> COALESCE(SUM(b.quantity_remaining), 0);