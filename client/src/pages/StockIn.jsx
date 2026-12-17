// Record a delivery. Calls sp_stock_in, which creates the batch, the transaction and adds to the item total.
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, get } from '../api.js';
import { useQuery } from '../useQuery.js';
import { fmt, today } from '../utils.js';
import DataTable from '../components/DataTable.jsx';
import ErrorBox from '../components/ErrorBox.jsx';
import PageHeader from '../components/PageHeader.jsx';
import QuantityInput from '../components/QuantityInput.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { useToast } from '../components/Toast.jsx';

export default function StockIn() {
  const [params] = useSearchParams();
  const toast = useToast();
  const [itemId, setItemId] = useState(params.get('itemId') || '');
  const [quantity, setQuantity] = useState(params.get('quantity') ? Number(params.get('quantity')) : '');
  const [expirationDate, setExpirationDate] = useState('');
  const [reason, setReason] = useState(params.get('reason') || 'PURCHASE');
  const [remarks, setRemarks] = useState('Supplier delivery');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  const items = useQuery(() => get('/items', { status: 'ACTIVE' }), []);
  const batches = useQuery(() => (itemId ? get(`/items/${itemId}/batches`) : Promise.resolve([])), [itemId]);
  const item = items.data?.find((i) => String(i.item_id) === String(itemId));

  async function submit(e) {
    e.preventDefault();
    setError(null);
    setResult(null);
    setBusy(true);
    try {
      const { data } = await api('/stock/in', {
        method: 'POST',
        body: { itemId: Number(itemId), quantity: Number(quantity), expirationDate, reason, remarks },
      });
      setResult(data[0]);
      toast(`Stock in recorded for ${item?.item_name}.`);
      setQuantity('');
      setExpirationDate('');
      items.reload();
      batches.reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="Stock in" subtitle="Record a delivery. Each delivery becomes its own batch." />
      <div className="grid-2">
        <form className="card form" onSubmit={submit}>
          <ErrorBox error={error} onClose={() => setError(null)} />
          <label className="field">
            <span>Item</span>
            <select value={itemId} onChange={(e) => { setItemId(e.target.value); setResult(null); }} required>
              <option value="">Choose an item</option>
              {(items.data || []).map((i) => <option key={i.item_id} value={i.item_id}>{i.item_name} ({i.quantity_display})</option>)}
            </select>
          </label>
          <label className="field">
            <span>Quantity{item ? ` (${item.unit})` : ''}</span>
            <QuantityInput unit={item?.unit} value={quantity} onChange={setQuantity} />
            <span className="field-hint">Whole numbers only.</span>
          </label>
          <label className="field">
            <span>Expiration date (optional)</span>
            <input type="date" min={today()} value={expirationDate} onChange={(e) => setExpirationDate(e.target.value)} />
            <span className="field-hint">Leave empty for items that do not expire.</span>
          </label>
          <label className="field">
            <span>Reason</span>
            <select value={reason} onChange={(e) => setReason(e.target.value)}>
              <option>PURCHASE</option>
              <option>CORRECTION</option>
            </select>
          </label>
          <label className="field">
            <span>Remarks</span>
            <input value={remarks} onChange={(e) => setRemarks(e.target.value)} maxLength={255} />
          </label>
          <button className="btn btn-primary" disabled={busy || !itemId}>{busy ? 'Saving...' : 'Record stock in'}</button>
        </form>

        <div>
          {result && (
            <div className="success-box">
              <strong>Stock in recorded.</strong>
              <div>New batch <strong>#{result.batch_id}</strong>: +{fmt(result.quantity_added)} {item?.unit}.</div>
              <div>Item total is now <strong>{fmt(result.new_item_quantity)} {item?.unit}</strong>.</div>
            </div>
          )}
          {itemId && (
            <div className="card">
              <div className="card-title">
                <h2>Batches of {item?.item_name || 'this item'}</h2>
                <Link to={`/inventory/${itemId}`}>Item page</Link>
              </div>
              <DataTable
                rows={batches.data}
                rowKey="batch_id"
                empty="No batches yet."
                columns={[
                  { key: 'batch_id', header: 'Batch' },
                  { key: 'expiration_date', header: 'Expires', render: (r) => r.expiration_date || 'No expiry' },
                  { key: 'quantity_remaining', header: 'Remaining', align: 'right', render: (r) => fmt(r.quantity_remaining) },
                  { key: 'batch_status', header: 'Status', render: (r) => <StatusBadge value={r.batch_status} /> },
                ]}
              />
            </div>
          )}
        </div>
      </div>
    </>
  );
}
