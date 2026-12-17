import { Link } from 'react-router-dom';
import { get } from '../api.js';
import { useQuery } from '../useQuery.js';
import { fmt } from '../utils.js';
import DataTable from '../components/DataTable.jsx';
import Loading from '../components/Loading.jsx';
import PageHeader from '../components/PageHeader.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

export default function Restock() {
  const q = useQuery(async () => {
    const [low, forecast] = await Promise.all([get('/reports/low-stock'), get('/reports/restock')]);
    return { low, forecast };
  }, []);

  return (
    <>
      <PageHeader title="Restock" subtitle="Items at or below their minimum stock level, and how much to reorder." />
      <Loading query={q}>
        {q.data && (
          <>
            <div className="card">
              <h2>Low-stock alerts</h2>
              <DataTable
                rows={q.data.low}
                rowKey="item_id"
                empty="Nothing is low on stock."
                rowClass={(r) => (r.stock_status === 'OUT OF STOCK' ? 'row-bad' : 'row-warn')}
                columns={[
                  { key: 'item_name', header: 'Item', render: (r) => <Link to={`/inventory/${r.item_id}`}>{r.item_name}</Link> },
                  { key: 'category_name', header: 'Category' },
                  { key: 'quantity', header: 'Quantity', align: 'right', render: (r) => `${fmt(r.quantity)} ${r.unit}` },
                  { key: 'minimum_stock_level', header: 'Minimum', align: 'right', render: (r) => `${fmt(r.minimum_stock_level)} ${r.unit}` },
                  { key: 'deficit', header: 'Deficit', align: 'right', render: (r) => fmt(r.deficit) },
                  { key: 'stock_status', header: 'Status', render: (r) => <StatusBadge value={r.stock_status} /> },
                ]}
              />
            </div>

            <div className="card">
              <h2>Reorder forecast</h2>
              <p className="muted">The suggestion is twice the minimum minus what is on hand, and never less than the minimum.</p>
              <DataTable
                rows={q.data.forecast}
                rowKey="item_id"
                empty="Nothing needs to be reordered."
                columns={[
                  { key: 'item_name', header: 'Item', render: (r) => <Link to={`/inventory/${r.item_id}`}>{r.item_name}</Link> },
                  { key: 'current_quantity', header: 'On hand', align: 'right', render: (r) => `${fmt(r.current_quantity)} ${r.unit}` },
                  { key: 'shortage', header: 'Shortage', align: 'right', render: (r) => fmt(r.shortage) },
                  { key: 'suggested_reorder_qty', header: 'Suggested reorder', align: 'right', render: (r) => <strong>{fmt(r.suggested_reorder_qty)} {r.unit}</strong> },
                  { key: 'priority', header: 'Priority', render: (r) => <StatusBadge value={r.priority} /> },
                  {
                    key: 'actions',
                    header: '',
                    render: (r) => (
                      <div className="row-actions">
                        <Link className="btn btn-small" to={`/stock-in?itemId=${r.item_id}&quantity=${r.suggested_reorder_qty}`}>Restock</Link>
                      </div>
                    ),
                  },
                ]}
              />
            </div>
          </>
        )}
      </Loading>
    </>
  );
}
