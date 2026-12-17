import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, get } from '../api.js';
import { useQuery } from '../useQuery.js';
import { fmt } from '../utils.js';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import CorrectCountDialog from '../components/CorrectCountDialog.jsx';
import DataTable from '../components/DataTable.jsx';
import ErrorBox from '../components/ErrorBox.jsx';
import Loading from '../components/Loading.jsx';
import PageHeader from '../components/PageHeader.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { useToast } from '../components/Toast.jsx';

export default function ItemDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [dialog, setDialog] = useState(null); // 'correct' | 'status' | 'delete'
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const q = useQuery(async () => {
    const [item, batches, history] = await Promise.all([
      get(`/items/${id}`),
      get(`/items/${id}/batches`),
      get('/reports/history', { itemId: id, limit: 10 }),
    ]);
    return { item, batches, history };
  }, [id]);

  const item = q.data?.item;
  const off = item?.status === 'DISCONTINUED';

  async function changeStatus() {
    setBusy(true);
    setError(null);
    try {
      const next = off ? 'ACTIVE' : 'DISCONTINUED';
      await api(`/items/${id}/status`, { method: 'PATCH', body: { status: next } });
      toast(`${item.item_name} is now ${next}.`);
      q.reload();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
      setDialog(null);
    }
  }

  async function remove() {
    setBusy(true);
    setError(null);
    try {
      await api(`/items/${id}`, { method: 'DELETE' });
      toast(`${item.item_name} was deleted.`);
      navigate('/inventory');
    } catch (err) {
      setError(err);
      setDialog(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title={item ? item.item_name : 'Item'} subtitle={item?.description}>
        <Link className="btn" to="/inventory">Back</Link>
        {item && (
          <>
            <Link className="btn" to={`/inventory/${id}/edit`}>Edit</Link>
            <Link className={`btn btn-primary ${off ? 'disabled' : ''}`} to={off ? '#' : `/stock-in?itemId=${id}`} onClick={(e) => off && e.preventDefault()} aria-disabled={off}>Stock in</Link>
            <Link className="btn" to={off ? '#' : `/stock-out?itemId=${id}`} onClick={(e) => off && e.preventDefault()} aria-disabled={off}>Stock out</Link>
          </>
        )}
      </PageHeader>

      <ErrorBox error={error} onClose={() => setError(null)} />
      <Loading query={q}>
        {q.data && (
          <>
            <div className="kpis">
              <div className="kpi">
                <div className="kpi-value">{item.quantity_display}</div>
                <div className="kpi-label">In stock ({fmt(item.quantity)} {item.unit})</div>
              </div>
              <div className="kpi">
                <div className="kpi-value">{fmt(item.minimum_stock_level)} <small>{item.unit}</small></div>
                <div className="kpi-label">Minimum stock level</div>
              </div>
              <div className="kpi">
                <div style={{ marginTop: 6 }}><StatusBadge value={item.stock_status} /></div>
                <div className="kpi-label" style={{ marginTop: 10 }}>{item.category_name} · {item.unit_name}</div>
              </div>
            </div>

            <div className="card">
              <div className="card-title">
                <h2>Batches</h2>
                <button className="btn btn-small" disabled={off} onClick={() => setDialog('correct')}>Correct count</button>
              </div>
              <DataTable
                rows={q.data.batches}
                rowKey="batch_id"
                empty="No deliveries yet."
                columns={[
                  { key: 'batch_id', header: 'Batch' },
                  { key: 'date_received', header: 'Received' },
                  { key: 'expiration_date', header: 'Expires', render: (r) => r.expiration_date || 'No expiry' },
                  { key: 'quantity_received', header: 'Received qty', align: 'right', render: (r) => fmt(r.quantity_received) },
                  { key: 'quantity_remaining', header: 'Remaining', align: 'right', render: (r) => <strong>{fmt(r.quantity_remaining)}</strong> },
                  { key: 'batch_status', header: 'Status', render: (r) => <StatusBadge value={r.batch_status} /> },
                ]}
              />
            </div>

            <div className="card">
              <div className="card-title">
                <h2>Latest movements</h2>
                <Link to={`/history?itemId=${id}`}>Full history</Link>
              </div>
              <DataTable
                rows={q.data.history}
                rowKey="transaction_id"
                empty="No movements yet."
                columns={[
                  { key: 'transaction_date', header: 'Date' },
                  { key: 'transaction_type', header: 'Type' },
                  { key: 'batch_id', header: 'Batch' },
                  { key: 'quantity', header: 'Quantity', align: 'right', render: (r) => fmt(r.quantity) },
                  { key: 'reason', header: 'Reason' },
                  { key: 'remarks', header: 'Remarks' },
                ]}
              />
            </div>

            <div className="card">
              <h2>Manage this item</h2>
              <p className="muted">
                Discontinue keeps the history and blocks new stock movements. Permanent delete only works for an item
                with no batches, transactions or recipes (for example, one added by mistake).
              </p>
              <div className="page-actions">
                <button className="btn" onClick={() => setDialog('status')}>{off ? 'Reactivate item' : 'Discontinue item'}</button>
                <button className="btn btn-danger" onClick={() => setDialog('delete')}>Delete permanently</button>
              </div>
            </div>
          </>
        )}
      </Loading>

      {dialog === 'correct' && item && <CorrectCountDialog item={item} onClose={() => setDialog(null)} onDone={q.reload} />}
      {dialog === 'status' && item && (
        <ConfirmDialog
          title={off ? 'Reactivate this item?' : 'Discontinue this item?'}
          message={off ? `${item.item_name} will be ACTIVE again.` : `${item.item_name} will be marked DISCONTINUED. Its history is kept, but no stock can be added or deducted.`}
          confirmLabel={off ? 'Reactivate' : 'Discontinue'}
          danger={!off}
          busy={busy}
          onConfirm={changeStatus}
          onCancel={() => setDialog(null)}
        />
      )}
      {dialog === 'delete' && item && (
        <ConfirmDialog
          title="Delete permanently?"
          message={`This runs DELETE on ${item.item_name}. If the item has batches, transactions or recipes, the database will refuse.`}
          confirmLabel="Delete"
          danger
          busy={busy}
          onConfirm={remove}
          onCancel={() => setDialog(null)}
        />
      )}
    </>
  );
}
