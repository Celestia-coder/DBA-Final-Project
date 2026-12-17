export const nf = new Intl.NumberFormat('en-US');
export const fmt = (n) => (n === null || n === undefined ? '' : nf.format(n));

/** YYYY-MM-DD for today + n days (local time). */
export function dateIn(days = 0) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const pad = (x) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export const today = () => dateIn(0);

/** g -> kg and ml -> L switch used by the quantity fields. */
export function bigUnit(unit) {
  if (unit === 'g') return { label: 'kg', factor: 1000 };
  if (unit === 'ml') return { label: 'L', factor: 1000 };
  return null;
}

/** Sort batches the way sp_stock_out will use them (FEFO): earliest expiry first, no expiry last. */
export function fefoOrder(batches) {
  return [...batches].sort((a, b) => {
    const an = a.expiration_date ? 0 : 1;
    const bn = b.expiration_date ? 0 : 1;
    if (an !== bn) return an - bn;
    if (a.expiration_date !== b.expiration_date) return (a.expiration_date || '') < (b.expiration_date || '') ? -1 : 1;
    if (a.date_received !== b.date_received) return a.date_received < b.date_received ? -1 : 1;
    return a.batch_id - b.batch_id;
  });
}
