import { useState } from 'react';
import { Link } from 'react-router-dom';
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

const STOCK_STATUSES = ['IN STOCK', 'LOW STOCK', 'OUT OF STOCK', 'DISCONTINUED'];

export default function Inventory() {
  const toast = useToast();
  const [filters, setFilters] = useState({ category: '', status: '', stockStatus: '', q: '' });
  const [correcting, setCorrecting] = useState(null);
  const [toggling, setToggling] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const categories = useQuery(() => get('/categories'), []);
  const items = useQuery(() => get('/items', filters), [filters]);

  const set = (key) => (e) => setFilters({ ...filters, [key]: e.target.value });

  async function changeStatus() {
    setBusy(true);
    setError(null);
    const next = toggling.status === 'ACTIVE' ? 'DISCONTINUED' : 'ACTIVE';
    try {
      await api(`/items/${toggling.item_id}/status`, { method: 'PATCH', body: { status: next } });
      toast(`${toggling.item_name} is now ${next}.`);
      setToggling(null);
      items.reload();
    } catch (err) {
      setError(err);
      setToggling(null);
    } finally {
      setBusy(false);
    }
  }

  const columns = [
    { key: 'item_name', header: 'Item', render: (r) => <Link to={`/inventory/${r.item_id}`}>{r.item_name}</Link> },
    { key: 'category_name', header: 'Category' },
    { key: 'quantity_display', header: 'Quantity', align: 'right', render: (r) => <strong className="num" title={`${fmt(r.quantity)} ${r.unit}`}>{r.quantity_display}</strong> },
    { key: 'minimum_stock_level', header: 'Minimum', align: 'right', render: (r) => `${fmt(r.minimum_stock_level)} ${r.unit}` },
    { key: 'stock_status', header: 'Status', render: (r) => <StatusBadge value={r.stock_status} /> },
    {
      key: 'actions',
      header: '',
      render: (r) => {
        const off = r.status === 'DISCONTINUED';
        return (
          <div className="row-actions">
            {off ? (
              <>
                <button className="btn btn-small" disabled title="Discontinued items cannot receive stock">Stock in</button>
                <button className="btn btn-small" disabled title="Discontinued items cannot be deducted">Stock out</button>
              </>
            ) : (
              <>
                <Link className="btn btn-small" to={`/stock-in?itemId=${r.item_id}`}>Stock in</Link>
                <Link className="btn btn-small" to={`/stock-out?itemId=${r.item_id}`}>Stock out</Link>
                <button className="btn btn-small" onClick={() => setCorrecting(r)}>Correct count</button>
              </>
            )}
            <Link className="btn btn-small" to={`/inventory/${r.item_id}/edit`}>Edit</Link>
            <button className="btn btn-small" onClick={() => setToggling(r)}>{off ? 'Reactivate' : 'Discontinue'}</button>
          </div>
        );
      },
    },
  ];

  return (
    <>
      <PageHeader title="Inventory" subtitle="Every ingredient and supply, with its current quantity.">
        <Link className="btn btn-primary" to="/inventory/new">Add item</Link>
      </PageHeader>

      <div className="filters">
        <label>Search
          <input value={filters.q} onChange={set('q')} placeholder="Item name" />
        </label>
        <label>Category
          <select value={filters.category} onChange={set('category')}>
            <option value="">All categories</option>
            {(categories.data || []).map((c) => <option key={c.category_id} value={c.category_name}>{c.category_name}</option>)}
          </select>
        </label>
        <label>Stock status
          <select value={filters.stockStatus} onChange={set('stockStatus')}>
            <option value="">All</option>
            {STOCK_STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label>Item status
          <select value={filters.status} onChange={set('status')}>
            <option value="">All</option>
            <option>ACTIVE</option>
            <option>DISCONTINUED</option>
          </select>
        </label>
        <button className="btn btn-ghost" onClick={() => setFilters({ category: '', status: '', stockStatus: '', q: '' })}>Clear</button>
      </div>

      <ErrorBox error={error} onClose={() => setError(null)} />
      <Loading query={items}>
        <div className="card">
          <DataTable columns={columns} rows={items.data} rowKey="item_id" empty="No items match these filters."
            rowClass={(r) => (r.stock_status === 'OUT OF STOCK' ? 'row-bad' : r.stock_status === 'LOW STOCK' ? 'row-warn' : '')} />
          <p className="muted">{items.data ? `${items.data.length} item(s)` : ''}</p>
        </div>
      </Loading>

      {correcting && (
        <CorrectCountDialog item={correcting} onClose={() => setCorrecting(null)} onDone={items.reload} />
      )}
      {toggling && (
        <ConfirmDialog
          title={toggling.status === 'ACTIVE' ? 'Discontinue this item?' : 'Reactivate this item?'}
          message={toggling.status === 'ACTIVE'
            ? `${toggling.item_name} will be marked DISCONTINUED. Its history is kept, but no stock can be added or deducted.`
            : `${toggling.item_name} will be ACTIVE again.`}
          confirmLabel={toggling.status === 'ACTIVE' ? 'Discontinue' : 'Reactivate'}
          danger={toggling.status === 'ACTIVE'}
          busy={busy}
          onConfirm={changeStatus}
          onCancel={() => setToggling(null)}
        />
      )}
    </>
  );
}
