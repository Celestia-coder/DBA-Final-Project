import { Link } from 'react-router-dom';
import { get } from '../api.js';
import { useQuery } from '../useQuery.js';
import Loading from '../components/Loading.jsx';
import PageHeader from '../components/PageHeader.jsx';

export default function Products() {
  const q = useQuery(() => get('/products'), []);
  return (
    <>
      <PageHeader title="Products" subtitle="The drinks on the menu. Open one to see its recipe (read-only)." />
      <Loading query={q}>
        <div className="product-grid">
          {(q.data || []).map((p) => (
            <Link key={p.product_id} to={`/products/${p.product_id}`} className="product-card">
              <h3>{p.product_name}</h3>
              <p className="muted">{p.description}</p>
              <div className="product-cups">{p.cups_remaining ?? 0}</div>
              <div className="muted">cups left · limited by {p.limiting_ingredient || 'n/a'}</div>
            </Link>
          ))}
        </div>
      </Loading>
    </>
  );
}
