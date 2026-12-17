'use strict';
/* =====================================================================
   Brewlevard – Coffee Shop Inventory Management (frontend)
   ---------------------------------------------------------------------
   Sample data is copied from 02_data.sql (dates are relative to today, like
   @today in the script). Quantities are whole numbers of g / ml / pcs.
   Data is kept in localStorage so the UI works on its own. To connect it
   to the real database, replace the functions in the "DATA LAYER" section
   with fetch() calls to your backend (PHP / Node / etc.).
   ===================================================================== */

const DB_KEY = 'brewlevard.db.v2';
const SOON_DAYS = 7;            // batches expiring within N days = EXPIRING SOON

/* ---------------------------------------------------------------- utils */
const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = n => Number(n).toLocaleString('en-US');
const pad = n => String(n).padStart(2, '0');
const fmtDate = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const todayStr = () => fmtDate(new Date());
const addDays = n => { const d = new Date(); d.setDate(d.getDate() + n); return fmtDate(d); };
const nowStamp = () => { const d = new Date(); return `${fmtDate(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`; };
const stampAgo = (days, h, m) => { const d = new Date(); d.setDate(d.getDate() - days); return `${fmtDate(d)} ${pad(h)}:${pad(m)}:00`; };
const daysUntil = s => { const [y, m, d] = s.split('-').map(Number); const t = new Date(); t.setHours(0, 0, 0, 0); return Math.round((new Date(y, m - 1, d) - t) / 864e5); };
const prettyDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); };
const prettyStamp = s => `${prettyDate(s.slice(0, 10))} · ${new Date(s.replace(' ', 'T')).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;
const trimNum = n => String(+Number(n).toFixed(2));
const byName = (a, b) => a.item_name.localeCompare(b.item_name);

/* Stock is stored as whole numbers of g / ml / pcs. Like v_current_stock.quantity_display,
   amounts of 1,000 or more are shown as kg / L (5300 g -> 5.3 kg, 15000 ml -> 15 L). */
const SHOW_KG_L = true;
function fmtQty(n, abbr) {
  if (SHOW_KG_L && abbr === 'g' && n >= 1000) return `${trimNum(n / 1000)} kg`;
  if (SHOW_KG_L && abbr === 'ml' && n >= 1000) return `${trimNum(n / 1000)} L`;
  return `${num(n)} ${abbr}`;
}

/* ============================================================ DATA LAYER */
let db;

function load() {
  try { const raw = localStorage.getItem(DB_KEY); if (raw) { db = JSON.parse(raw); return; } } catch (e) { /* ignore */ }
  seed();
}
function save() { try { localStorage.setItem(DB_KEY, JSON.stringify(db)); } catch (e) { /* ignore */ } }
const nextId = k => ++db.seq[k];

const itemOf = id => db.items.find(i => i.item_id === id);
const unitOf = it => db.units.find(u => u.unit_id === it.unit_id);
const catOf  = it => db.categories.find(c => c.category_id === it.category_id);
const fmtItem = (it, n = it.quantity) => fmtQty(n, unitOf(it).abbreviation);

/* ---- sample data: copied from 02_data.sql ---- */
function seed() {
  const CATEGORIES = [
    [1,"Coffee Beans","Whole bean coffee for espresso and pour-over"],
    [2,"Dairy","Milk, cream and dairy alternatives"],
    [3,"Syrups & Sauces","Flavoring syrups and sauces"],
    [4,"Powders & Tea","Matcha, cocoa and tea"],
    [5,"Sweeteners & Add-ons","Sugar, spices and ice"],
    [6,"Brewing Supplies","Filters for pour-over brewing"],
    [7,"Packaging","Cups, lids, sleeves and straws"]
  ];
  const UNITS = [
    [1,"Liter","L","VOLUME"],
    [2,"Milliliter","ml","VOLUME"],
    [3,"Kilogram","kg","WEIGHT"],
    [4,"Gram","g","WEIGHT"],
    [5,"Piece","pcs","COUNT"]
  ];
  const ITEMS = [
    [1,1,4,"Espresso Beans","Dark roast espresso blend",5300,"ACTIVE",3000],
    [2,1,4,"Single-Origin Beans","Benguet arabica, medium roast",2800,"ACTIVE",2000],
    [3,2,2,"Fresh Milk","Full cream fresh milk",15000,"ACTIVE",5000],
    [4,2,2,"Whipping Cream","Heavy cream for toppings",3700,"ACTIVE",1000],
    [5,2,2,"Oat Milk","Dairy-free milk alternative",6000,"ACTIVE",3000],
    [6,2,2,"Condensed Milk","Sweetened condensed milk",1300,"ACTIVE",1000],
    [7,3,2,"Caramel Syrup","Caramel flavoring syrup",1500,"ACTIVE",1000],
    [8,3,2,"Vanilla Syrup","Vanilla flavoring syrup",1400,"ACTIVE",1000],
    [9,3,2,"Hazelnut Syrup","Hazelnut flavoring syrup",600,"ACTIVE",1000],
    [10,3,2,"Chocolate Sauce","Chocolate sauce for mocha",1200,"ACTIVE",1000],
    [11,4,4,"Matcha Powder","Ceremonial grade matcha",300,"ACTIVE",300],
    [12,4,4,"Cocoa Powder","Unsweetened cocoa powder",1100,"ACTIVE",500],
    [13,4,4,"Black Tea Leaves","Loose black tea",0,"ACTIVE",300],
    [14,5,4,"White Sugar","Refined white sugar",3000,"ACTIVE",2000],
    [15,5,4,"Brown Sugar","Muscovado brown sugar",1500,"ACTIVE",1000],
    [16,5,4,"Cinnamon Powder","Ground cinnamon for toppings",250,"ACTIVE",100],
    [17,5,4,"Ice Cubes","Bagged ice cubes",26000,"ACTIVE",20000],
    [18,6,5,"Coffee Paper Filters","V60 paper filters for pour-over",150,"ACTIVE",100],
    [19,7,5,"Paper Cup 12oz","Hot drink cup, 12 oz",350,"ACTIVE",200],
    [20,7,5,"Paper Cup 16oz","Hot drink cup, 16 oz",300,"ACTIVE",200],
    [21,7,5,"Plastic Cup 16oz","Cold drink cup, 16 oz",280,"ACTIVE",200],
    [22,7,5,"Cup Lids","Universal cup lids",650,"ACTIVE",300],
    [23,7,5,"Paper Straws","Biodegradable straws",100,"ACTIVE",200],
    [24,7,5,"Cup Sleeves","Heat sleeves for hot cups",250,"ACTIVE",100]
  ];
  const PRODUCTS = [
    [1,"Caffe Latte","Espresso with steamed milk"],
    [2,"Cappuccino","Espresso with milk foam and cinnamon"],
    [3,"Caramel Macchiato","Espresso with milk and caramel, 16oz"],
    [4,"Americano","Espresso with hot water"],
    [5,"Iced Latte","Espresso, milk and ice"],
    [6,"Hazelnut Latte","Latte with hazelnut syrup"],
    [7,"Mocha","Espresso with chocolate and milk"],
    [8,"Matcha Latte","Matcha with milk and sugar"],
    [9,"Iced Vanilla Latte","Iced latte with vanilla syrup"],
    [10,"Spanish Latte","Espresso with milk and sweetened condensed milk"]
  ];
  const RECIPES = [
    [1,1,18],
    [1,3,200],
    [1,19,1],
    [1,22,1],
    [2,1,18],
    [2,3,150],
    [2,19,1],
    [2,22,1],
    [2,16,2],
    [3,1,18],
    [3,3,180],
    [3,7,30],
    [3,20,1],
    [3,22,1],
    [4,1,18],
    [4,19,1],
    [4,22,1],
    [5,1,18],
    [5,3,180],
    [5,17,150],
    [5,21,1],
    [5,22,1],
    [6,1,18],
    [6,3,200],
    [6,9,25],
    [6,19,1],
    [6,22,1],
    [7,1,18],
    [7,3,180],
    [7,10,30],
    [7,12,5],
    [7,20,1],
    [8,11,4],
    [8,3,200],
    [8,14,10],
    [8,19,1],
    [8,22,1],
    [9,1,18],
    [9,3,180],
    [9,8,20],
    [9,17,150],
    [9,21,1],
    [10,1,18],
    [10,3,150],
    [10,6,30],
    [10,19,1],
    [10,22,1]
  ];
  const BATCHES = [
    [1,1,10000,0,-45,60],
    [2,1,10000,5300,-14,120],
    [3,2,5000,2800,-30,90],
    [4,3,15000,0,-30,-17],
    [5,3,15000,0,-20,-7],
    [6,3,10000,3000,-12,3],
    [7,3,12000,12000,-3,10],
    [8,4,4000,0,-35,-22],
    [9,4,3000,1200,-12,-2],
    [10,4,3000,2500,-5,2],
    [11,5,6000,2000,-35,-3],
    [12,5,6000,4000,-14,60],
    [13,6,3000,1300,-30,5],
    [14,7,3000,1500,-35,200],
    [15,8,3000,1400,-30,220],
    [16,9,2500,600,-40,150],
    [17,10,2500,1200,-25,120],
    [18,11,1000,300,-30,100],
    [19,12,2000,1100,-35,200],
    [20,13,1000,0,-45,90],
    [21,14,10000,3000,-40,null],
    [22,15,5000,1500,-38,null],
    [23,16,400,250,-30,300],
    [24,17,60000,26000,-10,null],
    [25,18,300,150,-30,null],
    [26,19,1000,350,-40,null],
    [27,20,600,300,-40,null],
    [28,21,500,280,-30,null],
    [29,22,1500,650,-40,null],
    [30,23,500,100,-35,null],
    [31,24,400,250,-30,null]
  ];
  const TRANSACTIONS = [
    [1,1,"STOCK_IN",10000,"PURCHASE",45,8,0,"Supplier delivery"],
    [13,20,"STOCK_IN",1000,"PURCHASE",45,8,0,"Supplier delivery"],
    [9,16,"STOCK_IN",2500,"PURCHASE",40,8,0,"Supplier delivery"],
    [14,21,"STOCK_IN",10000,"PURCHASE",40,8,0,"Supplier delivery"],
    [19,26,"STOCK_IN",1000,"PURCHASE",40,8,0,"Supplier delivery"],
    [20,27,"STOCK_IN",600,"PURCHASE",40,8,0,"Supplier delivery"],
    [22,29,"STOCK_IN",1500,"PURCHASE",40,8,0,"Supplier delivery"],
    [15,22,"STOCK_IN",5000,"PURCHASE",38,8,0,"Supplier delivery"],
    [4,8,"STOCK_IN",4000,"PURCHASE",35,8,0,"Supplier delivery"],
    [5,11,"STOCK_IN",6000,"PURCHASE",35,8,0,"Supplier delivery"],
    [7,14,"STOCK_IN",3000,"PURCHASE",35,8,0,"Supplier delivery"],
    [12,19,"STOCK_IN",2000,"PURCHASE",35,8,0,"Supplier delivery"],
    [23,30,"STOCK_IN",500,"PURCHASE",35,8,0,"Supplier delivery"],
    [2,3,"STOCK_IN",5000,"PURCHASE",30,8,0,"Supplier delivery"],
    [3,4,"STOCK_IN",15000,"PURCHASE",30,8,0,"Supplier delivery"],
    [6,13,"STOCK_IN",3000,"PURCHASE",30,8,0,"Supplier delivery"],
    [8,15,"STOCK_IN",3000,"PURCHASE",30,8,0,"Supplier delivery"],
    [11,18,"STOCK_IN",1000,"PURCHASE",30,8,0,"Supplier delivery"],
    [16,23,"STOCK_IN",400,"PURCHASE",30,8,0,"Supplier delivery"],
    [18,25,"STOCK_IN",300,"PURCHASE",30,8,0,"Supplier delivery"],
    [21,28,"STOCK_IN",500,"PURCHASE",30,8,0,"Supplier delivery"],
    [24,31,"STOCK_IN",400,"PURCHASE",30,8,0,"Supplier delivery"],
    [1,1,"STOCK_OUT",5000,"USED",30,17,30,"Weekly usage"],
    [3,4,"STOCK_OUT",7500,"USED",27,17,30,"Weekly usage"],
    [10,17,"STOCK_IN",2500,"PURCHASE",25,8,0,"Supplier delivery"],
    [3,4,"STOCK_OUT",7500,"USED",22,17,30,"Weekly usage"],
    [4,8,"STOCK_OUT",3300,"USED",22,17,30,"Usage for the period"],
    [4,8,"STOCK_OUT",700,"EXPIRED",21,17,30,"Discarded: past expiration date"],
    [3,5,"STOCK_IN",15000,"PURCHASE",20,8,0,"Supplier delivery"],
    [5,11,"STOCK_OUT",4000,"USED",20,17,30,"Usage for the period"],
    [3,5,"STOCK_OUT",7500,"USED",17,17,30,"Weekly usage"],
    [1,1,"STOCK_OUT",5000,"USED",15,17,30,"Weekly usage"],
    [2,3,"STOCK_OUT",2200,"USED",15,17,30,"Weekly usage"],
    [1,2,"STOCK_IN",10000,"PURCHASE",14,8,0,"Supplier delivery"],
    [5,12,"STOCK_IN",6000,"PURCHASE",14,8,0,"Supplier delivery"],
    [3,6,"STOCK_IN",10000,"PURCHASE",12,8,0,"Supplier delivery"],
    [4,9,"STOCK_IN",3000,"PURCHASE",12,8,0,"Supplier delivery"],
    [3,5,"STOCK_OUT",7500,"USED",12,17,30,"Weekly usage"],
    [13,20,"STOCK_OUT",400,"USED",12,17,30,"Usage for the period"],
    [17,24,"STOCK_IN",60000,"PURCHASE",10,8,0,"Supplier delivery"],
    [7,14,"STOCK_OUT",1500,"USED",10,17,30,"Usage for the period"],
    [19,26,"STOCK_OUT",650,"USED",10,17,30,"Usage for the period"],
    [20,27,"STOCK_OUT",288,"USED",10,17,30,"Usage for the period"],
    [22,29,"STOCK_OUT",850,"USED",10,17,30,"Usage for the period"],
    [1,2,"STOCK_OUT",2500,"USED",9,17,30,"Weekly usage"],
    [4,9,"STOCK_OUT",1000,"USED",9,17,30,"Used for toppings"],
    [8,15,"STOCK_OUT",1600,"USED",9,17,30,"Usage for the period"],
    [3,6,"STOCK_OUT",4000,"USED",8,17,30,"Weekly usage"],
    [12,19,"STOCK_OUT",900,"USED",8,17,30,"Usage for the period"],
    [21,28,"STOCK_OUT",220,"USED",8,17,30,"Usage for the period"],
    [6,13,"STOCK_OUT",1700,"USED",6,17,30,"Usage for the period"],
    [18,25,"STOCK_OUT",150,"USED",6,17,30,"Usage for the period"],
    [20,27,"STOCK_OUT",12,"DAMAGED",6,17,30,"Crushed during delivery"],
    [4,10,"STOCK_IN",3000,"PURCHASE",5,8,0,"Supplier delivery"],
    [4,9,"STOCK_OUT",800,"USED",5,17,30,"Used for toppings"],
    [10,17,"STOCK_OUT",1300,"USED",5,17,30,"Usage for the period"],
    [16,23,"STOCK_OUT",150,"USED",5,17,30,"Usage for the period"],
    [9,16,"STOCK_OUT",1900,"USED",4,17,30,"Usage for the period"],
    [15,22,"STOCK_OUT",3300,"USED",4,17,30,"Usage for the period"],
    [24,31,"STOCK_OUT",150,"USED",4,17,30,"Usage for the period"],
    [3,7,"STOCK_IN",12000,"PURCHASE",3,8,0,"Supplier delivery"],
    [3,6,"STOCK_OUT",3000,"USED",3,17,30,"Weekly usage"],
    [14,21,"STOCK_OUT",7000,"USED",3,17,30,"Usage for the period"],
    [13,20,"STOCK_OUT",600,"USED",3,17,30,"Usage for the period"],
    [1,2,"STOCK_OUT",2200,"USED",2,17,30,"Weekly usage"],
    [5,12,"STOCK_OUT",2000,"USED",2,17,30,"Usage for the period"],
    [11,18,"STOCK_OUT",700,"USED",2,17,30,"Usage for the period"],
    [15,22,"STOCK_OUT",200,"CORRECTION",2,17,30,"Count correction after stock check"],
    [23,30,"STOCK_OUT",400,"USED",2,17,30,"Usage for the period"],
    [4,10,"STOCK_OUT",500,"USED",1,17,30,"Used for toppings"],
    [17,24,"STOCK_OUT",34000,"USED",1,17,30,"Usage for the period"]
  ];

  const maxId = arr => arr.reduce((m, r) => Math.max(m, r[0]), 0);
  db = {
    categories: CATEGORIES.map(([category_id, category_name, description]) => ({ category_id, category_name, description })),
    units: UNITS.map(([unit_id, unit_name, abbreviation, unit_type]) => ({ unit_id, unit_name, abbreviation, unit_type })),
    items: ITEMS.map(([item_id, category_id, unit_id, item_name, description, quantity, status, minimum_stock_level]) =>
      ({ item_id, category_id, unit_id, item_name, description, quantity, status, minimum_stock_level })),
    products: PRODUCTS.map(([product_id, product_name, description]) => ({ product_id, product_name, description })),
    recipes: RECIPES.map(([product_id, item_id, quantity_required], i) => ({ recipe_id: i + 1, product_id, item_id, quantity_required })),
    // batch: received N days ago; expiration is +N / -N days from today (or null)
    batches: BATCHES.map(([batch_id, item_id, quantity_received, quantity_remaining, recv, exp]) =>
      ({ batch_id, item_id, quantity_received, quantity_remaining, date_received: addDays(recv), expiration_date: exp === null ? null : addDays(exp) })),
    transactions: TRANSACTIONS.map(([item_id, batch_id, transaction_type, quantity, reason, daysAgo, h, m, remarks], i) =>
      ({ transaction_id: i + 1, item_id, batch_id, transaction_type, quantity, reason, transaction_date: stampAgo(daysAgo, h, m), remarks })),
    seq: { category: maxId(CATEGORIES), unit: maxId(UNITS), item: maxId(ITEMS), batch: maxId(BATCHES), tx: TRANSACTIONS.length, product: maxId(PRODUCTS), recipe: RECIPES.length }
  };
  save();
}

/* ---- stored procedures (same rules as 04_procedures.sql) ---- */
const STOCK_IN_REASONS  = ['PURCHASE', 'CORRECTION'];
const STOCK_OUT_REASONS = ['USED', 'DAMAGED', 'EXPIRED', 'CORRECTION'];

/* sp_stock_in: new batch + STOCK_IN transaction + item quantity, in one step */
function spStockIn(itemId, qty, expiration, reason, remarks, at = nowStamp()) {
  if (!Number.isInteger(qty) || qty <= 0) throw new Error('Quantity must be a whole number greater than 0.');
  if (!STOCK_IN_REASONS.includes(reason)) throw new Error('Reason must be PURCHASE or CORRECTION.');
  if (expiration && expiration < todayStr()) throw new Error('Expiration date is already in the past.');
  const it = itemOf(itemId);
  if (!it) throw new Error('Item does not exist.');
  if (it.status === 'DISCONTINUED') throw new Error('Item is DISCONTINUED; stock cannot be added.');
  const batch = { batch_id: nextId('batch'), item_id: itemId, quantity_received: qty, quantity_remaining: qty, date_received: at.slice(0, 10), expiration_date: expiration || null };
  db.batches.push(batch);
  db.transactions.push({ transaction_id: nextId('tx'), item_id: itemId, batch_id: batch.batch_id, transaction_type: 'STOCK_IN', quantity: qty, reason, transaction_date: at, remarks: remarks || null });
  it.quantity += qty;
  save();
  return { batch_id: batch.batch_id, item_id: itemId, quantity_added: qty, new_item_quantity: it.quantity };
}

/* FEFO = First-Expired-First-Out. Earliest expiration first, batches with no
   expiration last. USED never takes from batches that are already expired. */
function fefoBatches(itemId, reason) {
  const today = todayStr();
  return db.batches
    .filter(b => b.item_id === itemId && b.quantity_remaining > 0 && (reason !== 'USED' || !b.expiration_date || b.expiration_date >= today))
    .sort((a, b) => (a.expiration_date ? 0 : 1) - (b.expiration_date ? 0 : 1)
      || (a.expiration_date || '').localeCompare(b.expiration_date || '')
      || a.date_received.localeCompare(b.date_received) || a.batch_id - b.batch_id);
}
function fefoPlan(itemId, qty, reason) {
  const plan = []; let left = qty;
  for (const b of fefoBatches(itemId, reason)) {
    if (left <= 0) break;
    const take = Math.min(b.quantity_remaining, left);
    plan.push({ batch: b, take }); left -= take;
  }
  return plan;
}

/* sp_stock_out: takes from the batches (FEFO), one transaction per batch */
function spStockOut(itemId, qty, reason, remarks, at = nowStamp()) {
  if (!Number.isInteger(qty) || qty <= 0) throw new Error('Quantity must be a whole number greater than 0.');
  if (!STOCK_OUT_REASONS.includes(reason)) throw new Error('Reason must be USED, DAMAGED, EXPIRED or CORRECTION.');
  const it = itemOf(itemId);
  if (!it) throw new Error('Item does not exist.');
  if (it.status === 'DISCONTINUED') throw new Error('Item is DISCONTINUED; stock cannot be deducted.');
  const available = fefoBatches(itemId, reason).reduce((s, b) => s + b.quantity_remaining, 0);
  if (available < qty) throw new Error(`Insufficient stock: only ${fmtItem(it, available)} can be taken for ${reason}.` + (reason === 'USED' ? ' Expired batches are skipped for USED; use EXPIRED to write them off.' : ''));
  const plan = fefoPlan(itemId, qty, reason);
  plan.forEach(({ batch, take }) => {
    batch.quantity_remaining -= take;
    db.transactions.push({ transaction_id: nextId('tx'), item_id: itemId, batch_id: batch.batch_id, transaction_type: 'STOCK_OUT', quantity: take, reason, transaction_date: at, remarks: remarks || null });
  });
  it.quantity -= qty;
  save();
  return { item_id: itemId, quantity_removed: qty, new_item_quantity: it.quantity, batches_used: plan.length };
}

/* ---- item CRUD ---- */
function hasHistory(itemId) {
  return db.batches.some(b => b.item_id === itemId) || db.transactions.some(t => t.item_id === itemId) || db.recipes.some(r => r.item_id === itemId);
}
function saveItem(data, id) {
  const name = data.item_name.trim();
  if (!name) throw new Error('Item name is required.');
  if (db.items.some(i => i.item_name.toLowerCase() === name.toLowerCase() && i.item_id !== id)) throw new Error(`"${name}" already exists.`);
  if (!Number.isInteger(data.minimum_stock_level) || data.minimum_stock_level < 0) throw new Error('Minimum stock level must be 0 or more.');
  if (id) {
    const it = itemOf(id);
    Object.assign(it, { item_name: name, category_id: data.category_id, description: data.description || null, minimum_stock_level: data.minimum_stock_level, status: data.status });
    if (!hasHistory(id)) it.unit_id = data.unit_id;
  } else {
    db.items.push({ item_id: nextId('item'), category_id: data.category_id, unit_id: data.unit_id, item_name: name, description: data.description || null, quantity: 0, status: 'ACTIVE', minimum_stock_level: data.minimum_stock_level });
  }
  save();
}
function deleteItem(id) {
  if (hasHistory(id)) throw new Error('This item has batches, transactions or recipes. Discontinue it instead.');
  db.items = db.items.filter(i => i.item_id !== id);
  save();
}

/* ---- views (computed like 03_views.sql) ---- */
const stockStatus = it => it.quantity === 0 ? 'OUT OF STOCK' : it.quantity <= it.minimum_stock_level ? 'LOW STOCK' : 'IN STOCK';
const activeItems = () => db.items.filter(i => i.status === 'ACTIVE');
const byCatName = (a, b) => catOf(a).category_name.localeCompare(catOf(b).category_name) || byName(a, b);
const expiryOf = b => {
  if (!b.expiration_date) return { days: null, label: 'ACTIVE', cls: 'ok' };
  const days = daysUntil(b.expiration_date);
  if (days < 0) return { days, label: 'EXPIRED', cls: 'bad' };
  if (days === 0) return { days, label: 'EXPIRES TODAY', cls: 'warn' };
  if (days <= SOON_DAYS) return { days, label: 'EXPIRING SOON', cls: 'warn' };
  return { days, label: 'ACTIVE', cls: 'ok' };
};
const batchStatus = b => b.quantity_remaining === 0 ? { days: expiryOf(b).days, label: 'DEPLETED', cls: 'info' } : expiryOf(b);
const liveBatches = () => db.batches.filter(b => b.quantity_remaining > 0);

/* v_low_stock: active items at or below minimum */
function lowStock() {
  return activeItems().filter(i => i.quantity <= i.minimum_stock_level)
    .sort((a, b) => a.quantity - b.quantity || (b.minimum_stock_level - b.quantity) - (a.minimum_stock_level - a.quantity) || byName(a, b));
}
/* v_expiring_batches: expired or expiring within 7 days, with stock left */
function expiringBatches() {
  return liveBatches().filter(b => b.expiration_date && daysUntil(b.expiration_date) <= SOON_DAYS)
    .sort((a, b) => a.expiration_date.localeCompare(b.expiration_date) || b.quantity_remaining - a.quantity_remaining);
}
/* v_restock_forecast */
function restockForecast() {
  const rank = r => r.it.quantity === 0 ? 1 : r.shortage > 0 ? 2 : 3;
  return lowStock().map(it => {
    const shortage = it.minimum_stock_level - it.quantity;
    const priority = it.quantity === 0 ? ['CRITICAL', 'OUT OF STOCK', 'bad'] : shortage > 0 ? ['HIGH', 'BELOW MINIMUM', 'warn'] : ['MEDIUM', 'AT MINIMUM', 'info'];
    return { it, shortage, suggested: Math.max(it.minimum_stock_level * 2 - it.quantity, it.minimum_stock_level), priority };
  }).sort((a, b) => rank(a) - rank(b) || b.shortage - a.shortage || byName(a.it, b.it));
}
/* v_cups_remaining / v_recipe_details: discontinued ingredients count as 0 */
function cupsRemaining() {
  return db.products.map(p => {
    const ings = db.recipes.filter(r => r.product_id === p.product_id).map(r => {
      const it = itemOf(r.item_id), avail = it.status === 'ACTIVE' ? it.quantity : 0;
      return { r, it, ratio: avail / r.quantity_required, cups: Math.floor(avail / r.quantity_required) };
    });
    const limit = [...ings].sort((a, b) => a.ratio - b.ratio || a.it.item_id - b.it.item_id)[0];
    ings.sort((a, b) => a.it.item_name.localeCompare(b.it.item_name));
    return { p, ings, cups: limit ? limit.cups : 0, limiting: limit ? limit.it : null };
  }).sort((a, b) => b.cups - a.cups || a.p.product_name.localeCompare(b.p.product_name));
}
function dashboard() {
  const act = activeItems();
  return {
    active: act.length,
    inStock: act.filter(i => stockStatus(i) === 'IN STOCK').length,
    low: act.filter(i => stockStatus(i) === 'LOW STOCK').length,
    out: act.filter(i => stockStatus(i) === 'OUT OF STOCK').length,
    expired: liveBatches().filter(b => b.expiration_date && daysUntil(b.expiration_date) < 0).length,
    soon: liveBatches().filter(b => b.expiration_date && daysUntil(b.expiration_date) >= 0 && daysUntil(b.expiration_date) <= SOON_DAYS).length,
    products: db.products.length, transactions: db.transactions.length
  };
}

/* ================================================================== UI */
const ui = { move: { mode: 'in', item: null }, inv: { q: '', cat: 0, status: 'all' }, batch: 'active', hist: 'all', histAll: false };

const badge = (cls, text) => `<span class="badge ${cls}">${esc(text)}</span>`;
const statusBadge = it => {
  if (it.status === 'DISCONTINUED') return badge('dark', 'Discontinued');
  const s = stockStatus(it);
  return badge(s === 'IN STOCK' ? 'ok' : s === 'LOW STOCK' ? 'warn' : 'bad', s);
};
const expiryBadge = b => { const e = expiryOf(b); return badge(e.cls, e.label); };
const batchBadge = b => { const e = batchStatus(b); return badge(e.cls, e.label); };
const daysText = b => { const d = expiryOf(b).days; return d === null ? '—' : d < 0 ? `${-d} day${d === -1 ? '' : 's'} ago` : d === 0 ? 'Today' : `${d} day${d === 1 ? '' : 's'}`; };
const emptyState = (t, s) => `<div class="empty"><b>${t}</b>${s || ''}</div>`;

/* --- quantity field: type in g / ml / pcs or in kg / L; it is stored as a whole number of g / ml / pcs --- */
function multOptions(abbr) {
  const o = abbr === 'g' ? [['g', 1], ['kg', 1000]] : abbr === 'ml' ? [['ml', 1], ['L', 1000]] : [['pcs', 1]];
  return o.map(([l, m]) => `<option value="${m}">${l}</option>`).join('');
}
const qtyField = (name, abbr, value = '', min = 0) =>
  `<div class="qty"><input type="number" name="${name}" min="${min}" step="any" value="${value}" inputmode="decimal" required>
   <select name="${name}_mult" aria-label="Unit">${multOptions(abbr)}</select></div>`;
const setQtyUnit = (form, name, abbr) => { const s = form.elements[name + '_mult']; if (s) s.innerHTML = multOptions(abbr); };
const readQty = (form, name) => {
  const v = parseFloat(form.elements[name].value) * parseFloat(form.elements[name + '_mult'].value);
  const r = Math.round(v * 1000) / 1000;                 // avoid float noise such as 1.1 kg = 1100.0000000000002
  return Number.isInteger(r) ? r : NaN;                  // must be a whole number of g / ml / pcs
};
/* items are stored in g, ml or pcs only (kg and L exist in the unit table for reference) */
const storableUnits = () => db.units.filter(u => ['g', 'ml', 'pcs'].includes(u.abbreviation));

/* action icons for the inventory table */
const ICONS = {
  in: '<path d="M12 5v14M5 12h14"/>',
  out: '<path d="M5 12h14"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>',
  pause: '<circle cx="12" cy="12" r="9"/><path d="M5.7 5.7l12.6 12.6"/>',
  play: '<circle cx="12" cy="12" r="9"/><path d="M10 8.5l5.5 3.5-5.5 3.5z"/>',
  del: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'
};
const icon = (k, label, attrs = '', cls = '') => `<button class="icon-btn ${cls}" ${attrs} title="${label}" aria-label="${label}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[k]}</svg></button>`;

/* ---------------------------------------------------------- dashboard */
function viewDashboard() {
  const d = dashboard();
  const low = lowStock().slice(0, 6);
  const exp = expiringBatches().slice(0, 6);
  const recent = [...db.transactions].sort((a, b) => b.transaction_date.localeCompare(a.transaction_date) || b.transaction_id - a.transaction_id).slice(0, 7);
  const cups = cupsRemaining().filter(c => c.ings.length).sort((a, b) => a.cups - b.cups).slice(0, 5);
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const needs = d.low + d.out + d.expired + d.soon;

  return `
  <section class="hero">
    <div>
      <p class="eyebrow">${new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</p>
      <h1>${greet}, barista.</h1>
      <p>${needs ? `${needs} thing${needs === 1 ? '' : 's'} need your attention today: low stock and batches that are expiring or expired.` : 'Everything is stocked and fresh. Nice work!'}</p>
      <div class="hero-actions">
        <a class="btn btn-light" href="#/movements" data-action="stock" data-mode="in">Record stock in</a>
        <a class="btn btn-ghost" href="#/inventory">View inventory</a>
      </div>
    </div>
    <div class="hero-art" aria-hidden="true">
      <svg viewBox="0 0 200 200">
        <circle cx="100" cy="104" r="92" fill="#f6efe6" opacity=".95"/>
        <circle cx="100" cy="104" r="80" fill="#fff"/>
        <circle cx="100" cy="104" r="62" fill="#e8dccb"/>
        <circle cx="100" cy="104" r="54" fill="#2a160d"/>
        <circle cx="100" cy="104" r="48" fill="#4a2815"/>
        <path d="M100 126c-20-14-26-26-18-34 6-6 14-3 18 4 4-7 12-10 18-4 8 8 2 20-18 34z" fill="#e6c9a3"/>
      </svg>
      <svg class="hero-bean" style="left:-6px;top:6px;transform:rotate(-20deg)"><use href="#bean"/></svg>
      <svg class="hero-bean" style="right:-10px;bottom:14px;transform:rotate(40deg);width:32px;height:32px"><use href="#bean"/></svg>
      <svg class="hero-bean" style="right:10px;top:-8px;transform:rotate(95deg);width:20px;height:20px"><use href="#bean"/></svg>
    </div>
  </section>

  <section class="stats">
    <a class="stat plain" href="#/inventory"><div class="n">${d.active}</div><div class="l">Active items</div></a>
    <a class="stat ok" href="#/inventory"><div class="n">${d.inStock}</div><div class="l">In stock</div></a>
    <a class="stat warn" href="#/restock"><div class="n">${d.low}</div><div class="l">Low stock</div></a>
    <a class="stat bad" href="#/restock"><div class="n">${d.out}</div><div class="l">Out of stock</div></a>
    <a class="stat warn" href="#/batches"><div class="n">${d.soon}</div><div class="l">Batches expiring soon</div></a>
    <a class="stat bad" href="#/batches"><div class="n">${d.expired}</div><div class="l">Expired, still in stock</div></a>
  </section>

  <section class="grid-2">
    <div class="card">
      <div class="card-head"><h2>Low &amp; out of stock</h2><a href="#/restock">Restock list →</a></div>
      ${low.length ? `<ul class="list">${low.map(it => `
        <li><div class="li-main"><div class="li-title">${esc(it.item_name)}</div><div class="li-sub">${fmtItem(it)} on hand · min ${fmtItem(it, it.minimum_stock_level)}</div></div>
        <div class="li-right">${statusBadge(it)}</div></li>`).join('')}</ul>` : emptyState('All stocked up', 'No items are below their minimum level.')}
    </div>
    <div class="card">
      <div class="card-head"><h2>Expiring batches</h2><a href="#/batches">All batches →</a></div>
      ${exp.length ? `<ul class="list">${exp.map(b => { const it = itemOf(b.item_id); return `
        <li><div class="li-main"><div class="li-title">${esc(it.item_name)} <span class="li-sub">· Batch #${b.batch_id}</span></div><div class="li-sub">${fmtItem(it, b.quantity_remaining)} left · ${prettyDate(b.expiration_date)}</div></div>
        <div class="li-right">${expiryBadge(b)}<div class="li-sub">${daysText(b)}</div></div></li>`; }).join('')}</ul>` : emptyState('Nothing expiring', 'No batches expire in the next ' + SOON_DAYS + ' days.')}
    </div>
  </section>

  <section class="grid-2">
    <div class="card">
      <div class="card-head"><h2>Recent movements</h2><a href="#/movements">Full history →</a></div>
      ${recent.length ? `<ul class="list">${recent.map(t => { const it = itemOf(t.item_id), inn = t.transaction_type === 'STOCK_IN'; return `
        <li><div class="row-l"><span class="dot ${inn ? 'in' : 'out'}">${inn ? '+' : '−'}</span>
          <div class="li-main"><div class="li-title">${esc(it.item_name)}</div><div class="li-sub">${prettyStamp(t.transaction_date)} · ${t.reason}</div></div></div>
        <div class="li-right ${inn ? 'plus' : 'minus'}">${inn ? '+' : '−'}${fmtItem(it, t.quantity)}</div></li>`; }).join('')}</ul>` : emptyState('No movements yet')}
    </div>
    <div class="card">
      <div class="card-head"><h2>Drinks running low</h2><a href="#/menu">Full menu →</a></div>
      <ul class="list">${cups.map(c => `
        <li><div class="li-main"><div class="li-title">${esc(c.p.product_name)}</div><div class="li-sub">Limited by ${esc(c.limiting.item_name)}</div></div>
        <div class="li-right"><b>${num(c.cups)}</b> <span class="li-sub">cups</span></div></li>`).join('')}</ul>
    </div>
  </section>`;
}

/* ---------------------------------------------------------- inventory */
function inventoryRows() {
  const { q, cat, status } = ui.inv;
  const rows = db.items.filter(it => {
    if (cat && it.category_id !== cat) return false;
    if (q && !(`${it.item_name} ${it.description || ''}`.toLowerCase().includes(q.toLowerCase()))) return false;
    if (status === 'discontinued') return it.status === 'DISCONTINUED';
    if (status === 'all') return it.status === 'ACTIVE';
    return it.status === 'ACTIVE' && stockStatus(it) === ({ in: 'IN STOCK', low: 'LOW STOCK', out: 'OUT OF STOCK' })[status];
  }).sort(byCatName);
  if (!rows.length) return { html: `<tr><td colspan="6">${emptyState('No items found', 'Try a different search or filter.')}</td></tr>`, count: 0 };
  return {
    count: rows.length,
    html: rows.map(it => {
      const disc = it.status === 'DISCONTINUED';
      return `<tr class="${disc ? 'muted' : ''}">
        <td><div class="name">${esc(it.item_name)}</div>${it.description ? `<div class="desc">${esc(it.description)}</div>` : ''}</td>
        <td>${esc(catOf(it).category_name)}</td>
        <td class="num"><b>${fmtItem(it)}</b></td>
        <td class="num">${fmtItem(it, it.minimum_stock_level)}</td>
        <td>${statusBadge(it)}</td>
        <td class="actions">
          ${icon('in', 'Stock in', `data-action="stock" data-mode="in" data-id="${it.item_id}" ${disc ? 'disabled' : ''}`)}
          ${icon('out', 'Stock out', `data-action="stock" data-mode="out" data-id="${it.item_id}" ${it.quantity === 0 || disc ? 'disabled' : ''}`)}
          ${icon('edit', 'Edit', `data-action="edit-item" data-id="${it.item_id}"`)}
          ${icon(disc ? 'play' : 'pause', disc ? 'Reactivate' : 'Discontinue', `data-action="toggle-status" data-id="${it.item_id}"`)}
          ${icon('del', 'Delete', `data-action="delete-item" data-id="${it.item_id}"`, 'danger')}
        </td></tr>`;
    }).join('')
  };
}
function viewInventory() {
  const { html, count } = inventoryRows();
  return `
  <div class="page-head">
    <div><h1>Inventory</h1></div>
    <div class="head-actions"><button class="btn btn-primary" data-action="add-item">+ New item</button></div>
  </div>
  <div class="chips" id="cat-chips">${catChips()}</div>
  <div class="card">
    <div class="toolbar">
      <div class="search"><input id="inv-search" type="search" placeholder="Search items…" value="${esc(ui.inv.q)}" autocomplete="off"></div>
      <select id="inv-status" style="width:auto">
        ${[['all', 'All active items'], ['in', 'In stock'], ['low', 'Low stock'], ['out', 'Out of stock'], ['discontinued', 'Discontinued']].map(([v, l]) => `<option value="${v}" ${ui.inv.status === v ? 'selected' : ''}>${l}</option>`).join('')}
      </select>
      <span class="tiny" id="inv-count">${count} item${count === 1 ? '' : 's'}</span>
    </div>
    <div class="table-wrap"><table>
      <thead><tr><th>Item</th><th>Category</th><th class="num">On hand</th><th class="num">Minimum</th><th>Status</th><th></th></tr></thead>
      <tbody id="inv-rows">${html}</tbody>
    </table></div>
  </div>`;
}
const catChips = () => [{ category_id: 0, category_name: 'All' }, ...db.categories]
  .map(c => `<button class="chip ${ui.inv.cat === c.category_id ? 'active' : ''}" data-action="inv-cat" data-id="${c.category_id}">${esc(c.category_name)}</button>`).join('');
function refreshInventory() {
  const { html, count } = inventoryRows();
  $('#inv-rows').innerHTML = html;
  $('#inv-count').textContent = `${count} item${count === 1 ? '' : 's'}`;
  $('#cat-chips').innerHTML = catChips();
}

/* ------------------------------------------------------ stock movement */
function viewMovements() {
  const items = activeItems().sort(byName);
  const m = ui.move;
  if (!items.find(i => i.item_id === m.item)) m.item = items[0] ? items[0].item_id : null;
  const it = itemOf(m.item);
  const inMode = m.mode === 'in';
  const abbr = it ? unitOf(it).abbreviation : 'pcs';
  const hist = [...db.transactions]
    .filter(t => ui.hist === 'all' || t.transaction_type === ui.hist)
    .sort((a, b) => b.transaction_date.localeCompare(a.transaction_date) || b.transaction_id - a.transaction_id);
  const shown = ui.histAll ? hist : hist.slice(0, 30);

  return `
  <div class="page-head">
    <div><h1>Stock Movement</h1></div>
  </div>
  <div class="grid-move">
    <div class="card">
      <div class="seg" role="tablist">
        <button type="button" class="${inMode ? 'active' : ''}" data-action="move-mode" data-mode="in">Stock in</button>
        <button type="button" class="${!inMode ? 'active out' : ''}" data-action="move-mode" data-mode="out">Stock out</button>
      </div>
      <form data-form="movement" id="move-form" autocomplete="off">
        <div class="field"><label for="move-item">Item</label>
          <select name="item_id" id="move-item" required>
            ${items.map(i => `<option value="${i.item_id}" ${i.item_id === m.item ? 'selected' : ''}>${esc(i.item_name)} — ${fmtItem(i)}</option>`).join('')}
          </select></div>
        <div class="form-row">
          <div class="field"><label>Quantity</label>${qtyField('qty', abbr, '', 0.001)}</div>
          <div class="field"><label for="move-reason">Reason</label>
            <select name="reason" id="move-reason">${(inMode ? STOCK_IN_REASONS : STOCK_OUT_REASONS).map(r => `<option>${r}</option>`).join('')}</select></div>
        </div>
        ${inMode ? `<div class="field"><label for="move-exp">Expiration date <span style="font-weight:400;color:var(--muted)">(optional)</span></label>
          <input type="date" name="exp" id="move-exp" min="${todayStr()}"><div class="hint">Leave empty for items that do not expire, like packaging.</div></div>` : ''}
        <div class="field"><label for="move-remarks">Remarks</label><input name="remarks" id="move-remarks" maxlength="255" placeholder="${inMode ? 'e.g. Delivery A – supplier invoice #123' : 'e.g. Morning rush'}"></div>
        <button class="btn btn-primary" type="submit" ${it ? '' : 'disabled'}>${inMode ? 'Record stock in' : 'Record stock out'}</button>
      </form>
    </div>
    <div class="card" id="move-side"></div>
  </div>

  <div class="card" style="margin-top:20px">
    <div class="card-head"><h2>Movement history</h2>
      <select id="hist-filter" style="width:auto">
        ${[['all', 'All movements'], ['STOCK_IN', 'Stock in'], ['STOCK_OUT', 'Stock out']].map(([v, l]) => `<option value="${v}" ${ui.hist === v ? 'selected' : ''}>${l}</option>`).join('')}
      </select></div>
    <div class="table-wrap"><table>
      <thead><tr><th>Date &amp; time</th><th>Item</th><th>Type</th><th class="num">Quantity</th><th>Reason</th><th>Batch</th><th>Remarks</th></tr></thead>
      <tbody>${shown.map(t => { const x = itemOf(t.item_id), inn = t.transaction_type === 'STOCK_IN'; return `
        <tr><td>${prettyStamp(t.transaction_date)}</td><td class="name">${esc(x.item_name)}</td>
        <td>${badge(inn ? 'ok' : 'bad', inn ? 'Stock in' : 'Stock out')}</td>
        <td class="num ${inn ? 'plus' : 'minus'}">${inn ? '+' : '−'}${fmtItem(x, t.quantity)}</td>
        <td>${t.reason}</td><td>#${t.batch_id}</td><td>${esc(t.remarks || '—')}</td></tr>`; }).join('') || `<tr><td colspan="7">${emptyState('No movements yet')}</td></tr>`}</tbody>
    </table></div>
    <p class="tiny">Showing ${shown.length} of ${hist.length} movements. ${hist.length > 30 ? `<button class="link" data-action="hist-toggle">${ui.histAll ? 'Show latest 30' : 'Show all'}</button>` : ''}</p>
  </div>`;
}
/* right-hand snapshot: on-hand, batches in FEFO order, and a preview of the stock-out */
function updateMoveSide() {
  const side = $('#move-side'); if (!side) return;
  const it = itemOf(ui.move.item);
  if (!it) { side.innerHTML = emptyState('No active items', 'Add an item first.'); return; }
  const form = $('#move-form');
  const qty = readQty(form, 'qty'), reason = form.elements.reason.value;
  const out = ui.move.mode === 'out';
  const all = fefoBatches(it.item_id, 'ANY');
  const usable = out ? fefoBatches(it.item_id, reason) : all;
  const avail = usable.reduce((s, b) => s + b.quantity_remaining, 0);
  const plan = out && qty > 0 ? fefoPlan(it.item_id, Math.min(qty, avail), reason) : [];
  const takeOf = id => (plan.find(p => p.batch.batch_id === id) || { take: 0 }).take;
  const after = out ? it.quantity - (qty > 0 ? qty : 0) : it.quantity + (qty > 0 ? qty : 0);
  const skipped = b => out && !usable.includes(b);

  side.innerHTML = `
    <div class="snap">
      <div><p class="eyebrow">${esc(catOf(it).category_name)}</p><h2>${esc(it.item_name)}</h2></div>
      ${statusBadge(it)}
    </div>
    <div class="big">${fmtItem(it)}</div>
    <div class="li-sub">on hand · minimum ${fmtItem(it, it.minimum_stock_level)}</div>
    ${qty > 0 ? `<div class="panel">After this ${out ? 'stock out' : 'stock in'}: <b>${fmtItem(it, Math.max(after, 0))}</b></div>` : ''}
    ${out && qty > avail ? `<div class="panel warn">Only ${fmtItem(it, avail)} can be taken for ${reason}.${reason === 'USED' && avail < it.quantity ? ' Expired batches are skipped for USED. Use EXPIRED to write them off.' : ''}</div>` : ''}
    <div class="panel"><h4>Batches · first to expire first</h4>
      ${all.length ? all.map(b => `<div class="fefo ${takeOf(b.batch_id) ? 'take' : ''}" ${skipped(b) ? 'style="opacity:.5"' : ''}>
        <span>#${b.batch_id} · ${b.expiration_date ? prettyDate(b.expiration_date) : 'No expiry'} ${b.expiration_date ? expiryBadge(b) : ''}${skipped(b) ? ' <i>skipped</i>' : ''}</span>
        <span>${takeOf(b.batch_id) ? `− ${fmtItem(it, takeOf(b.batch_id))} of ` : ''}${fmtItem(it, b.quantity_remaining)}</span></div>`).join('')
        : '<div class="li-sub">No stock in any batch.</div>'}
    </div>`;
}

/* ----------------------------------------------------- batches & expiry */
function viewBatches() {
  const f = ui.batch;
  const rows = db.batches.filter(b => {
    const st = batchStatus(b).label;
    if (f === 'empty') return st === 'DEPLETED';
    if (st === 'DEPLETED') return false;
    return f === 'active' || (f === 'expired' && st === 'EXPIRED') || (f === 'soon' && (st === 'EXPIRING SOON' || st === 'EXPIRES TODAY'));
  }).sort((a, b) => f === 'empty' ? a.batch_id - b.batch_id : (a.expiration_date || '9999').localeCompare(b.expiration_date || '9999') || a.batch_id - b.batch_id);
  const d = dashboard();
  return `
  <div class="page-head"><div><h1>Batches &amp; Expiry</h1></div></div>
  <div class="chips">
    ${[['active', `With stock (${liveBatches().length})`], ['soon', `Expiring soon (${d.soon})`], ['expired', `Expired (${d.expired})`], ['empty', 'Depleted']].map(([v, l]) =>
      `<button class="chip ${f === v ? 'active' : ''}" data-action="batch-filter" data-v="${v}">${l}</button>`).join('')}
  </div>
  <div class="card"><div class="table-wrap"><table>
    <thead><tr><th>Batch</th><th>Item</th><th>Received</th><th>Expires</th><th>Remaining</th><th>Days left</th><th>Status</th></tr></thead>
    <tbody>${rows.map(b => { const it = itemOf(b.item_id), pct = Math.round(b.quantity_remaining / b.quantity_received * 100); return `
      <tr><td>#${b.batch_id}</td><td class="name">${esc(it.item_name)}</td><td>${prettyDate(b.date_received)}</td>
      <td>${b.expiration_date ? prettyDate(b.expiration_date) : '—'}</td>
      <td><b>${fmtItem(it, b.quantity_remaining)}</b> <span class="li-sub">of ${fmtItem(it, b.quantity_received)}</span><div class="bar"><i style="width:${pct}%"></i></div></td>
      <td>${daysText(b)}</td><td>${batchBadge(b)}</td></tr>`; }).join('') || `<tr><td colspan="7">${emptyState('No batches here')}</td></tr>`}</tbody>
  </table></div></div>
  <p class="tiny">Expired batches that still have stock are skipped by stock out with reason USED. Write them off with the reason EXPIRED.</p>`;
}

/* ------------------------------------------------------------ restock */
function viewRestock() {
  const rows = restockForecast();
  const c = k => rows.filter(r => r.priority[0] === k).length;
  return `
  <div class="page-head"><div><h1>Restock</h1></div>
    <div class="head-actions"><button class="btn btn-ghost" data-action="copy-restock" ${rows.length ? '' : 'disabled'}>Copy reorder list</button></div></div>
  <section class="stats" style="margin-top:0;margin-bottom:20px">
    <div class="stat bad"><div class="n">${c('CRITICAL')}</div><div class="l">Critical · out of stock</div></div>
    <div class="stat warn"><div class="n">${c('HIGH')}</div><div class="l">High · below minimum</div></div>
    <div class="stat plain"><div class="n">${c('MEDIUM')}</div><div class="l">Medium · at minimum</div></div>
  </section>
  <div class="card"><div class="table-wrap"><table>
    <thead><tr><th>Item</th><th class="num">Current</th><th class="num">Minimum</th><th class="num">Shortage</th><th class="num">Suggested reorder</th><th>Priority</th><th></th></tr></thead>
    <tbody>${rows.map(r => `<tr><td class="name">${esc(r.it.item_name)}<div class="desc">${esc(catOf(r.it).category_name)}</div></td>
      <td class="num">${fmtItem(r.it)}</td><td class="num">${fmtItem(r.it, r.it.minimum_stock_level)}</td><td class="num">${fmtItem(r.it, r.shortage)}</td>
      <td class="num"><b>${fmtItem(r.it, r.suggested)}</b></td><td>${badge(r.priority[2], `${r.priority[0]} · ${r.priority[1]}`)}</td>
      <td class="actions"><button class="link" data-action="stock" data-mode="in" data-id="${r.it.item_id}">Stock in</button></td></tr>`).join('')
      || `<tr><td colspan="7">${emptyState('Nothing to reorder', 'Every active item is above its minimum.')}</td></tr>`}</tbody>
  </table></div></div>`;
}

/* --------------------------------------------------------------- menu */
const cupSvg = `<svg class="cup" viewBox="0 0 60 60"><circle cx="30" cy="30" r="28" fill="#fff"/><circle cx="30" cy="30" r="20" fill="#e8dccb"/><circle cx="30" cy="30" r="16" fill="#2a160d"/><circle cx="30" cy="30" r="14" fill="#4a2815"/><path d="M30 38c-6-4-8-8-5.5-10.5 2-2 4.5-1 5.5 1 1-2 3.5-3 5.5-1C38 30 36 34 30 38z" fill="#e6c9a3"/></svg>`;
function viewMenu() {
  const list = cupsRemaining();
  return `
  <div class="page-head"><div><h1>Menu &amp; Recipes</h1></div></div>
  <div class="menu-grid">${list.map(c => `
    <article class="card drink">
      <div class="drink-top">${cupSvg}<div><h3>${esc(c.p.product_name)}</h3><div class="li-sub" style="margin-bottom:4px">${esc(c.p.description || '')}</div>${c.cups === 0 ? badge('bad', 'Unavailable') : c.cups < 30 ? badge('warn', 'Running low') : badge('ok', 'Available')}</div></div>
      <div class="drink-body">
        <div class="cups">${num(c.cups)}<small>cups left</small></div>
        <ul class="recipe">${c.ings.map(x => `<li class="${x.it === c.limiting ? 'limit' : ''}"><span>${esc(x.it.item_name)}${x.it === c.limiting ? ' · limiting' : ''}</span><span>${fmtItem(x.it, x.r.quantity_required)}</span></li>`).join('')}</ul>
      </div>
    </article>`).join('')}</div>`;
}

/* ============================================================== modals */
const modal = $('#modal');
let pendingConfirm = null;
const openModal = html => { modal.innerHTML = html; if (!modal.open) modal.showModal(); };
const closeModal = () => { if (modal.open) modal.close(); };
modal.addEventListener('close', () => { if (pendingConfirm) { const p = pendingConfirm; pendingConfirm = null; p(false); } });
modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
const confirmBox = ({ title, text, ok = 'Confirm', danger = false }) => new Promise(res => {
  pendingConfirm = res;
  openModal(`<div class="modal-body"><h3>${esc(title)}</h3><p class="sub">${esc(text)}</p>
    <div class="modal-actions"><button class="btn btn-ghost" data-action="modal-no">Cancel</button>
    <button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-action="modal-yes">${esc(ok)}</button></div></div>`);
});

function itemModal(id) {
  const it = id ? itemOf(id) : null;
  const locked = it && hasHistory(it.item_id);
  const unit = it ? unitOf(it) : storableUnits()[0];
  openModal(`<div class="modal-body">
    <h3>${it ? 'Edit item' : 'New item'}</h3>
    <p class="sub">${it ? 'Quantity is not edited here. Use Stock Movement so the history stays correct.' : 'New items start at 0 and become ACTIVE. Add stock with Stock in.'}</p>
    <form data-form="item" data-id="${it ? it.item_id : ''}" autocomplete="off">
      <div class="field"><label for="f-name">Item name</label><input id="f-name" name="item_name" maxlength="100" required value="${esc(it ? it.item_name : '')}" placeholder="e.g. Soy Milk"></div>
      <div class="form-row">
        <div class="field"><label for="f-cat">Category</label><select id="f-cat" name="category_id">${db.categories.map(c => `<option value="${c.category_id}" ${it && it.category_id === c.category_id ? 'selected' : ''}>${esc(c.category_name)}</option>`).join('')}</select></div>
        <div class="field"><label for="f-unit">Unit</label><select id="f-unit" name="unit_id" ${locked ? 'disabled' : ''}>${storableUnits().map(u => `<option value="${u.unit_id}" ${u.unit_id === unit.unit_id ? 'selected' : ''}>${esc(u.unit_name)} (${u.abbreviation})</option>`).join('')}</select>
          ${locked ? '<div class="hint">Locked: this item already has stock history.</div>' : ''}</div>
      </div>
      <div class="field"><label for="f-desc">Description</label><input id="f-desc" name="description" maxlength="255" value="${esc(it ? it.description : '')}" placeholder="Optional"></div>
      <div class="form-row">
        <div class="field"><label>Minimum stock level</label>${qtyField('min', unit.abbreviation, it ? it.minimum_stock_level : '', 0)}<div class="hint">You get a low-stock alert at or below this.</div></div>
        ${it ? `<div class="field"><label for="f-status">Status</label><select id="f-status" name="status"><option ${it.status === 'ACTIVE' ? 'selected' : ''}>ACTIVE</option><option ${it.status === 'DISCONTINUED' ? 'selected' : ''}>DISCONTINUED</option></select></div>` : ''}
      </div>
      <div class="modal-actions"><button type="button" class="btn btn-ghost" data-action="modal-no">Cancel</button><button class="btn btn-primary" type="submit">${it ? 'Save changes' : 'Add item'}</button></div>
    </form></div>`);
  setTimeout(() => { const n = $('#f-name'); if (n) n.focus(); }, 30);
}

/* ============================================================== toasts */
function toast(msg, type = '') {
  const t = document.createElement('div'); t.className = `toast ${type}`; t.textContent = msg;
  $('#toasts').appendChild(t); setTimeout(() => t.remove(), 4200);
}

/* ============================================================== router */
const routes = { dashboard: viewDashboard, inventory: viewInventory, movements: viewMovements, batches: viewBatches, restock: viewRestock, menu: viewMenu };
function currentRoute() { const r = (location.hash.replace(/^#\/?/, '') || 'dashboard').split('?')[0]; return routes[r] ? r : 'dashboard'; }
function render(keepScroll = true) {
  const r = currentRoute(), y = window.scrollY;
  $('#app').innerHTML = routes[r]();
  $$('#nav a').forEach(a => a.classList.toggle('active', a.dataset.route === r));
  if (r === 'movements') updateMoveSide();
  window.scrollTo(0, keepScroll ? y : 0);
}
window.addEventListener('hashchange', () => render(false));

/* ============================================================== events */
const actions = {
  'add-item': () => itemModal(),
  'edit-item': el => itemModal(+el.dataset.id),
  'modal-no': () => closeModal(),
  'modal-yes': () => { const p = pendingConfirm; pendingConfirm = null; closeModal(); if (p) p(true); },
  'inv-cat': el => { ui.inv.cat = +el.dataset.id; refreshInventory(); },
  'hist-toggle': () => { ui.histAll = !ui.histAll; render(); },
  'batch-filter': el => { ui.batch = el.dataset.v; render(); },
  'move-mode': el => { ui.move.mode = el.dataset.mode; render(); },
  'stock': el => {
    ui.move.mode = el.dataset.mode;
    if (el.dataset.id) ui.move.item = +el.dataset.id;
    if (currentRoute() === 'movements') render(false); else location.hash = '#/movements';
  },
  'toggle-status': async el => {
    const it = itemOf(+el.dataset.id), disc = it.status === 'DISCONTINUED';
    const ok = await confirmBox({ title: disc ? 'Reactivate item?' : 'Discontinue item?', ok: disc ? 'Reactivate' : 'Discontinue',
      text: disc ? `${it.item_name} will be available for stock in again.` : `${it.item_name} will be marked DISCONTINUED. Its movement history is kept.` });
    if (!ok) return;
    it.status = disc ? 'ACTIVE' : 'DISCONTINUED'; save(); render(); toast(`${it.item_name} is now ${it.status}.`, 'ok');
  },
  'delete-item': async el => {
    const it = itemOf(+el.dataset.id);
    if (hasHistory(it.item_id)) { toast(`${it.item_name} has batches, transactions or recipes. Discontinue it instead.`, 'error'); return; }
    const ok = await confirmBox({ title: 'Delete permanently?', text: `${it.item_name} has no history and will be removed for good. This cannot be undone.`, ok: 'Delete', danger: true });
    if (!ok) return;
    try { deleteItem(it.item_id); render(); toast(`${it.item_name} deleted.`, 'ok'); } catch (e) { toast(e.message, 'error'); }
  },
  'copy-restock': () => {
    const text = 'Brewlevard reorder list\n' + restockForecast().map(r => `- ${r.it.item_name}: order ${fmtItem(r.it, r.suggested)} (${r.priority[0]})`).join('\n');
    (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => toast('Reorder list copied.', 'ok'), () => toast('Could not copy. Select the table instead.', 'error'));
  },
  'reset-demo': async () => {
    const ok = await confirmBox({ title: 'Reset demo data?', text: 'All changes you made will be replaced by the original sample data.', ok: 'Reset', danger: true });
    if (!ok) return; seed(); render(false); toast('Demo data restored.', 'ok');
  }
};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-action]'); if (!el || el.disabled) return;
  const fn = actions[el.dataset.action]; if (!fn) return;
  if (el.tagName === 'A' && el.dataset.action !== 'stock') e.preventDefault();
  fn(el);
});

const forms = {
  movement(f) {
    const itemId = +f.elements.item_id.value, qty = readQty(f, 'qty'), it = itemOf(itemId);
    const remarks = f.elements.remarks.value.trim(), reason = f.elements.reason.value;
    if (ui.move.mode === 'in') {
      const r = spStockIn(itemId, qty, f.elements.exp ? f.elements.exp.value || null : null, reason, remarks);
      toast(`Stock in recorded · Batch #${r.batch_id} · ${it.item_name} is now ${fmtItem(it)}.`, 'ok');
    } else {
      const r = spStockOut(itemId, qty, reason, remarks);
      toast(`Stock out recorded · ${r.batches_used} batch${r.batches_used === 1 ? '' : 'es'} used · ${it.item_name} is now ${fmtItem(it)}.`, 'ok');
    }
    render();
  },
  item(f) {
    const id = f.dataset.id ? +f.dataset.id : null;
    saveItem({
      item_name: f.elements.item_name.value, category_id: +f.elements.category_id.value, unit_id: +f.elements.unit_id.value,
      description: f.elements.description.value.trim(), minimum_stock_level: readQty(f, 'min'), status: f.elements.status ? f.elements.status.value : 'ACTIVE'
    }, id);
    closeModal(); render(); toast(id ? 'Item updated.' : 'Item added. Use Stock in to add its first delivery.', 'ok');
  }
};
document.addEventListener('submit', e => {
  const f = e.target.closest('form[data-form]'); if (!f) return;
  e.preventDefault();
  try { forms[f.dataset.form](f); } catch (err) { toast(err.message, 'error'); }
});

document.addEventListener('input', e => {
  if (e.target.id === 'inv-search') { ui.inv.q = e.target.value; refreshInventory(); }
  else if (e.target.closest('#move-form')) updateMoveSide();
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'inv-status') { ui.inv.status = t.value; refreshInventory(); }
  else if (t.id === 'hist-filter') { ui.hist = t.value; render(); }
  else if (t.id === 'move-item') {
    ui.move.item = +t.value; const f = t.form; f.elements.qty.value = '';
    setQtyUnit(f, 'qty', unitOf(itemOf(ui.move.item)).abbreviation); updateMoveSide();
  }
  else if (t.id === 'f-unit') setQtyUnit(t.form, 'min', db.units.find(u => u.unit_id === +t.value).abbreviation);
  else if (t.closest('#move-form')) updateMoveSide();
});

/* =============================================================== start */
load();
render(false);