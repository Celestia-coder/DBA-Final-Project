import { useState } from 'react';
import { Link } from 'react-router-dom';
import { get } from '../api.js';
import { useQuery } from '../useQuery.js';
import { fmt } from '../utils.js';
import DataTable from '../components/DataTable.jsx';
import Loading from '../components/Loading.jsx';
import PageHeader from '../components/PageHeader.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

const STATUSES = ['ACTIVE', 'EXPIRING SOON', 'EXPIRED', 'DEPLETED'];

export default function Batches() {
  const [status, setStatus] = useState('');
  const q = useQuery(() => get('/reports/batches', { status }), [status]);

  return (
    <>
      <PageHeader title="Batches" subtitle="Every delivery, with how much is left and where it is in its life." />
      <div className="tabs">
        <button className={`tab ${status === '' ? 'active' : ''}`} onClick={() => setStatus('')}>All</button>
        {STATUSES.map((s) => (
          <button key={s} className={`tab ${status === s ? 'active' : ''}`} onClick={() => setStatus(s)}>{s}</button>
        ))}
      </div>
      <Loading query={q}>
        <div className="card">
          <DataTable
            rows={q.data}
            rowKey="batch_id"
            empty="No batches with this status."
            columns={[
              { key: 'batch_id', header: 'Batch' },
              { key: 'item_name', header: 'Item', render: (r) => <Link to={`/inventory/${r.item_id}`}>{r.item_name}</Link> },
              { key: 'date_received', header: 'Received' },
              { key: 'expiration_date', header: 'Expires', render: (r) => r.expiration_date || 'No expiry' },
              { key: 'quantity_received', header: 'Received qty', align: 'right', render: (r) => `${fmt(r.quantity_received)} ${r.unit}` },
              { key: 'quantity_remaining', header: 'Remaining', align: 'right', render: (r) => <strong>{fmt(r.quantity_remaining)}</strong> },
              { key: 'bar', header: '', render: (r) => <div className="bar"><div style={{ width: `${(r.quantity_remaining / r.quantity_received) * 100}%` }} /></div> },
              { key: 'batch_status', header: 'Status', render: (r) => <StatusBadge value={r.batch_status} /> },
            ]}
          />
        </div>
      </Loading>
    </>
  );
}
