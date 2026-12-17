import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { get } from '../api.js';
import { useQuery } from '../useQuery.js';
import { fmt } from '../utils.js';
import DataTable from '../components/DataTable.jsx';
import Loading from '../components/Loading.jsx';
import PageHeader from '../components/PageHeader.jsx';

const REASONS = ['USED', 'DAMAGED', 'EXPIRED', 'PURCHASE', 'CORRECTION'];

export default function History() {
  const [params] = useSearchParams();
  const [filters, setFilters] = useState({ itemId: params.get('itemId') || '', type: '', reason: '', from: '', to: '' });
  const items = useQuery(() => get('/items'), []);
  const q = useQuery(() => get('/reports/history', { ...filters, limit: 200 }), [filters]);

  const set = (key) => (e) => setFilters({ ...filters, [key]: e.target.value });

  return (
    <>
      <PageHeader title="Stock history" subtitle="Every stock in and stock out, newest first." />
      <div className="filters">
        <label>Item
          <select value={filters.itemId} onChange={set('itemId')}>
            <option value="">All items</option>
            {(items.data || []).map((i) => <option key={i.item_id} value={i.item_id}>{i.item_name}</option>)}
          </select>
        </label>
        <label>Type
          <select value={filters.type} onChange={set('type')}>
            <option value="">All</option>
            <option>STOCK_IN</option>
            <option>STOCK_OUT</option>
          </select>
        </label>
        <label>Reason
          <select value={filters.reason} onChange={set('reason')}>
            <option value="">All</option>
            {REASONS.map((r) => <option key={r}>{r}</option>)}
          </select>
        </label>
        <label>From
          <input type="date" value={filters.from} onChange={set('from')} />
        </label>
        <label>To
          <input type="date" value={filters.to} onChange={set('to')} />
        </label>
        <button className="btn btn-ghost" onClick={() => setFilters({ itemId: '', type: '', reason: '', from: '', to: '' })}>Clear</button>
      </div>
      <Loading query={q}>
        <div className="card">
          <DataTable
            rows={q.data}
            rowKey="transaction_id"
            empty="No movements match these filters."
            columns={[
              { key: 'transaction_id', header: 'ID' },
              { key: 'transaction_date', header: 'Date' },
              { key: 'item_name', header: 'Item' },
              { key: 'batch_id', header: 'Batch' },
              { key: 'transaction_type', header: 'Type', render: (r) => <span className={`badge ${r.transaction_type === 'STOCK_IN' ? 'badge-green' : 'badge-orange'}`}>{r.transaction_type}</span> },
              { key: 'quantity', header: 'Quantity', align: 'right', render: (r) => `${fmt(r.quantity)} ${r.unit}` },
              { key: 'reason', header: 'Reason' },
              { key: 'remarks', header: 'Remarks' },
            ]}
          />
          <p className="muted">{q.data ? `${q.data.length} row(s)${q.data.length === 200 ? ' (showing the latest 200)' : ''}` : ''}</p>
        </div>
      </Loading>
    </>
  );
}
