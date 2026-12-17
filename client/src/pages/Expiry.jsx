import { useState } from 'react';
import { Link } from 'react-router-dom';
import { get } from '../api.js';
import { useQuery } from '../useQuery.js';
import { fmt } from '../utils.js';
import DataTable from '../components/DataTable.jsx';
import Loading from '../components/Loading.jsx';
import PageHeader from '../components/PageHeader.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

const TABS = [
  ['ALL', 'All'],
  ['EXPIRED', 'Expired'],
  ['SOON', 'Expiring soon'],
];

export default function Expiry() {
  const [tab, setTab] = useState('ALL');
  const q = useQuery(() => get('/reports/expiring'), []);

  const rows = (q.data || []).filter((r) =>
    tab === 'ALL' ? true : tab === 'EXPIRED' ? r.expiry_status === 'EXPIRED' : r.expiry_status !== 'EXPIRED');

  return (
    <>
      <PageHeader title="Expiry" subtitle="Batches that are already expired or expire within 7 days, with stock still on the shelf." />
      <div className="tabs">
        {TABS.map(([key, label]) => (
          <button key={key} className={`tab ${tab === key ? 'active' : ''}`} onClick={() => setTab(key)}>{label}</button>
        ))}
      </div>
      <Loading query={q}>
        <div className="card">
          <DataTable
            rows={rows}
            rowKey="batch_id"
            empty="No batches in this list."
            rowClass={(r) => (r.expiry_status === 'EXPIRED' ? 'row-bad' : 'row-warn')}
            columns={[
              { key: 'item_name', header: 'Item', render: (r) => <Link to={`/inventory/${r.item_id}`}>{r.item_name}</Link> },
              { key: 'batch_id', header: 'Batch' },
              { key: 'quantity_remaining', header: 'Remaining', align: 'right', render: (r) => `${fmt(r.quantity_remaining)} ${r.unit}` },
              { key: 'expiration_date', header: 'Expires' },
              { key: 'days_remaining', header: 'Days left', align: 'right' },
              { key: 'expiry_status', header: 'Status', render: (r) => <StatusBadge value={r.expiry_status} /> },
              {
                key: 'actions',
                header: '',
                render: (r) => r.expiry_status === 'EXPIRED' ? (
                  <div className="row-actions">
                    <Link className="btn btn-small" to={`/stock-out?itemId=${r.item_id}&reason=EXPIRED&quantity=${r.quantity_remaining}`}>Write off</Link>
                  </div>
                ) : null,
              },
            ]}
          />
        </div>
      </Loading>
    </>
  );
}
