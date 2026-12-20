USE brewlevard;

-- ---------- 1. CREATE (new item): Soy Milk, minimum 5,000 ml (5 L) ----------
INSERT INTO inventory_item (category_id, unit_id, item_name, description, minimum_stock_level)
VALUES ((SELECT category_id FROM category WHERE category_name = 'Dairy'),
        (SELECT unit_id FROM unit WHERE abbreviation = 'ml'),
        'Soy Milk', 'Dairy-free soy milk', 5000);
 
SELECT item_id, item_name, category_name, quantity_display, minimum_stock_level, status, stock_status
FROM v_current_stock WHERE item_name = 'Soy Milk';

-- ---------- 2. CREATE (stock in): two deliveries, different expiry dates ----------
-- DELIVERY 1 
CALL sp_stock_in((SELECT item_id FROM inventory_item WHERE item_name = 'Soy Milk'), 5000,
                 DATE_ADD(CURDATE(), INTERVAL 3 DAY), 'PURCHASE', 'Delivery A - 5 L, expires in 3 days');
-- DELIVERY 2
CALL sp_stock_in((SELECT item_id FROM inventory_item WHERE item_name = 'Soy Milk'), 10000,
                 DATE_ADD(CURDATE(), INTERVAL 10 DAY), 'PURCHASE', 'Delivery B - 10 L, expires in 10 days');

-- Batches: one row per delivery (shows each batch's quantity and expiry)
SELECT i.item_name, b.batch_id, b.quantity_received, b.quantity_remaining, b.date_received, b.expiration_date
FROM stock_batch b JOIN inventory_item i ON i.item_id = b.item_id
WHERE i.item_name = 'Soy Milk' ORDER BY b.batch_id;

-- Item total: the sum of all its batches (5,000 + 10,000 = 15,000 ml = 15 L)
SELECT item_name, quantity, quantity_display, stock_status FROM v_current_stock WHERE item_name = 'Soy Milk';

-- ---------- 3. READ ----------
-- 3a. available coffee beans
SELECT item_name, quantity, quantity_display, minimum_stock_level, stock_status
FROM v_current_stock WHERE category_name = 'Coffee Beans';

-- 3b. cups from 3 liters (3,000 ml) of milk
SELECT p.product_name, ri.quantity_required AS ml_per_cup, FLOOR(3000 / ri.quantity_required) AS cups
FROM recipe_ingredient ri JOIN product p ON p.product_id = ri.product_id
WHERE ri.item_id = (SELECT item_id FROM inventory_item WHERE item_name = 'Fresh Milk')
ORDER BY cups DESC, p.product_name;

-- 3c. cups of every drink we can still make, and what limits it
SELECT * FROM v_cups_remaining;

-- 3d. low or out of stock
SELECT item_name, quantity, unit, minimum_stock_level, deficit, stock_status FROM v_low_stock;

-- 3e. expiring or already expired
SELECT batch_id, item_name, quantity_remaining, unit, expiration_date, days_remaining, expiry_status
FROM v_expiring_batches;

-- 3f. what to reorder
SELECT item_name, current_quantity, minimum_stock_level, shortage, suggested_reorder_qty, priority
FROM v_restock_forecast;

-- 3g. one-screen summary
SELECT * FROM v_dashboard;

-- ---------- 4. UPDATE (item details): Fresh Milk minimum 5 L -> 8 L ----------
SELECT item_name, quantity_display, minimum_stock_level, stock_status FROM v_current_stock WHERE item_name = 'Fresh Milk';
UPDATE inventory_item SET minimum_stock_level = 8000 WHERE item_name = 'Fresh Milk';
SELECT item_name, quantity_display, minimum_stock_level, stock_status FROM v_current_stock WHERE item_name = 'Fresh Milk';

-- ---------- 5. UPDATE (quantity) ----------
-- 5a. stock out across batches (FEFO): 7,000 ml = 5,000 from the earlier batch + 2,000 from the next
CALL sp_stock_out((SELECT item_id FROM inventory_item WHERE item_name = 'Soy Milk'), 7000, 'USED', 'Morning rush');
 
SELECT i.item_name, b.batch_id, b.quantity_received, b.quantity_remaining, b.expiration_date
FROM stock_batch b JOIN inventory_item i ON i.item_id = b.item_id
WHERE i.item_name = 'Soy Milk' ORDER BY b.batch_id;

-- 5b. correct a miscount: beans show 5.3 kg, the scale says 5 kg (stock out 300 g, reason CORRECTION)
SELECT item_name, quantity, quantity_display FROM v_current_stock WHERE item_name = 'Espresso Beans';

CALL sp_stock_out((SELECT item_id FROM inventory_item WHERE item_name = 'Espresso Beans'), 300,
                  'CORRECTION', 'Recount: scale showed 5 kg');
SELECT item_name, quantity, quantity_display FROM v_current_stock WHERE item_name = 'Espresso Beans';

-- 5c. write off the expired Whipping Cream batch (reason EXPIRED may take expired stock)
SELECT item_name, batch_id, quantity_remaining, expiration_date, batch_status
FROM v_batch_inventory WHERE item_name = 'Whipping Cream' ORDER BY expiration_date;

CALL sp_stock_out((SELECT item_id FROM inventory_item WHERE item_name = 'Whipping Cream'), 1200,
                  'EXPIRED', 'Discarded: past expiration date');
                  
SELECT item_name, batch_id, quantity_remaining, expiration_date, batch_status
FROM v_batch_inventory WHERE item_name = 'Whipping Cream' ORDER BY expiration_date;

-- 5d. movement history of Soy Milk
SELECT transaction_id, transaction_date, batch_id, transaction_type, quantity, reason, remarks
FROM v_stock_history WHERE item_name = 'Soy Milk' ORDER BY transaction_id;

-- ---------- 6. DELETE (discontinue): history is kept ----------
UPDATE inventory_item SET status = 'DISCONTINUED' WHERE item_name = 'Soy Milk';
SELECT item_name, quantity_display, status FROM v_current_stock WHERE item_name = 'Soy Milk';
SELECT 'Soy Milk' AS item_name, COUNT(*) AS history_rows_kept FROM stock_transaction
WHERE item_id = (SELECT item_id FROM inventory_item WHERE item_name = 'Soy Milk');

-- ---------- 7. DELETE (permanent): an item entered by mistake ----------
INSERT INTO inventory_item (category_id, unit_id, item_name, description, minimum_stock_level)
VALUES ((SELECT category_id FROM category WHERE category_name = 'Packaging'),
        (SELECT unit_id FROM unit WHERE abbreviation = 'pcs'),
        'Test Item (Mistake)', 'Entered by mistake', 0);
SELECT item_id, item_name FROM inventory_item WHERE item_name = 'Test Item (Mistake)';
DELETE FROM inventory_item WHERE item_name = 'Test Item (Mistake)';
SELECT 'Test Item (Mistake)' AS item_name, COUNT(*) AS rows_left FROM inventory_item WHERE item_name = 'Test Item (Mistake)';

-- ---------- 8. CHECK: item totals agree with batches (expect no rows) ----------
SELECT i.item_id, i.item_name, i.quantity, COALESCE(SUM(b.quantity_remaining), 0) AS batch_total
FROM inventory_item i LEFT JOIN stock_batch b ON b.item_id = i.item_id
GROUP BY i.item_id, i.item_name, i.quantity
HAVING i.quantity <> COALESCE(SUM(b.quantity_remaining), 0);
