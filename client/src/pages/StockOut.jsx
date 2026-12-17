// Record stock used, damaged, expired or corrected. Calls sp_stock_out, which deducts oldest-expiry first (FEFO).
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, get } from '../api.js';
import { useQuery } from '../useQuery.js';
import { fefoOrder, fmt, today } from '../utils.js';
import DataTable from '../components/DataTable.jsx';
import ErrorBox from '../components/ErrorBox.jsx';
import PageHeader from '../components/PageHeader.jsx';
import QuantityInput from '../components/QuantityInput.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { useToast } from '../components/Toast.jsx';

const REASONS = ['USED', 'DAMAGED', 'EXPIRED', 'CORRECTION'];

export default function StockOut() {
  const [params] = useSearchParams();
  const toast = useToast();
  const [itemId, setItemId] = useState(params.get('itemId') || '');
  const [quantity, setQuantity] = useState(params.get('quantity') ? Number(params.get('quantity')) : '');
  const [reason, setReason] = useState(REASONS.includes(params.get('reason')) ? params.get('reason') : 'USED');
  const [remarks, setRemarks] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  const items = useQuery(() => get('/items', { status: 'ACTIVE' }), []);
  const batches = useQuery(() => (itemId ? get(`/items/${itemId}/batches`) : Promise.resolve([])), [itemId]);
  const item = items.data?.find((i) => String(i.item_id) === String(itemId));

  // FEFO preview: shows which batches will be used, in order. Display only; sp_stock_out does the real work.
  const plan = (() => {
    let needed = Number(quantity) || 0;
    const t = today();
    return fefoOrder((batches.data || []).filter((b) => b.quantity_remaining > 0)).map((b) => {
      const expired = Boolean(b.expiration_date) && b.expiration_date < t;
      const skipped = reason === 'USED' && expired;
      let take = 0;
      if (!skipped && needed > 0) {
        take = Math.min(b.quantity_remaining, needed);
        needed -= take;
      }
      return { ...b, expired, skipped, take };
    });
  })();
  const usable = plan.filter((b) => !b.skipped).reduce((s, b) => s + b.quantity_remaining, 0);
  const tooMuch = Number(quantity) > usable;

  async function submit(e) {
    e.preventDefault();
    setError(null);
    setResult(null);
    setBusy(true);
    try {
      const { data } = await api('/stock/out', {
        method: 'POST',
        body: { itemId: Number(itemId), quantity: Number(quantity), reason, remarks },
      });
      setResult(data);
      toast(`Stock out recorded for ${item?.item_name}.`);
      setQuantity('');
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
      <PageHeader title="Stock out" subtitle="Record stock that was used, damaged, expired or corrected. The oldest-expiring batch is used first." />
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
          </label>
          <label className="field">
            <span>Reason</span>
            <select value={reason} onChange={(e) => setReason(e.target.value)}>
              {REASONS.map((r) => <option key={r}>{r}</option>)}
            </select>
            <span className="field-hint">USED never takes from expired batches. Use EXPIRED to write those off.</span>
          </label>
          <label className="field">
            <span>Remarks</span>
            <input value={remarks} onChange={(e) => setRemarks(e.target.value)} maxLength={255} />
          </label>
          {itemId && quantity !== '' && tooMuch && (
            <div className="warn-box">
              Only {fmt(usable)} {item?.unit} can be used for {reason}. You can still submit to see the database's answer.
            </div>
          )}
          <button className="btn btn-primary" disabled={busy || !itemId}>{busy ? 'Saving...' : 'Record stock out'}</button>
        </form>

        <div>
          {result && (
            <div className="success-box">
              <strong>Stock out recorded.</strong> One row per batch that was used:
              <DataTable
                rows={result}
                rowKey="transaction_id"
                columns={[
                  { key: 'transaction_id', header: 'Transaction' },
                  { key: 'batch_id', header: 'Batch' },
                  { key: 'expiration_date', header: 'Expires', render: (r) => r.expiration_date || 'No expiry' },
                  { key: 'deducted', header: 'Deducted', align: 'right', render: (r) => fmt(r.deducted) },
                  { key: 'reason', header: 'Reason' },
                ]}
              />
            </div>
          )}
          {itemId && (
            <div className="card">
              <div className="card-title">
                <h2>Batch order (FEFO preview)</h2>
                <Link to={`/inventory/${itemId}`}>Item page</Link>
              </div>
              <DataTable
                rows={plan}
                rowKey="batch_id"
                empty="This item has no stock in any batch."
                rowClass={(r) => (r.skipped ? 'row-skip' : '')}
                columns={[
                  { key: 'batch_id', header: 'Batch' },
                  { key: 'expiration_date', header: 'Expires', render: (r) => r.expiration_date || 'No expiry' },
                  { key: 'quantity_remaining', header: 'Remaining', align: 'right', render: (r) => fmt(r.quantity_remaining) },
                  { key: 'take', header: 'Will take', align: 'right', render: (r) => (r.skipped ? 'skipped' : r.take ? <strong>{fmt(r.take)}</strong> : '-') },
                  { key: 'status', header: '', render: (r) => (r.expired ? <StatusBadge value="EXPIRED" /> : null) },
                ]}
              />
              <p className="muted">Earliest expiry is used first; batches with no expiry date are used last.</p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
