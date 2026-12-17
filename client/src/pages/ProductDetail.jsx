import { Link, useParams } from 'react-router-dom';
import { get } from '../api.js';
import { useQuery } from '../useQuery.js';
import { fmt } from '../utils.js';
import DataTable from '../components/DataTable.jsx';
import Loading from '../components/Loading.jsx';
import PageHeader from '../components/PageHeader.jsx';

export default function ProductDetail() {
  const { id } = useParams();
  const q = useQuery(async () => {
    const [recipe, products] = await Promise.all([get(`/products/${id}/recipe`), get('/products')]);
    return { recipe, product: products.find((p) => String(p.product_id) === String(id)) };
  }, [id]);

  const lowest = q.data ? Math.min(...q.data.recipe.map((r) => r.servings_possible)) : null;

  return (
    <>
      <PageHeader title={q.data?.product?.product_name || 'Recipe'} subtitle="Ingredients for one cup. The highlighted row limits how many cups can be made.">
        <Link className="btn" to="/products">Back</Link>
      </PageHeader>
      <Loading query={q}>
        {q.data && (
          <div className="card">
            <DataTable
              rows={q.data.recipe}
              rowKey="item_id"
              rowClass={(r) => (r.servings_possible === lowest ? 'recipe-limit' : '')}
              columns={[
                { key: 'item_name', header: 'Ingredient', render: (r) => <Link to={`/inventory/${r.item_id}`}>{r.item_name}</Link> },
                { key: 'quantity_required', header: 'Per cup', align: 'right', render: (r) => `${fmt(r.quantity_required)} ${r.unit}` },
                { key: 'current_stock', header: 'In stock', align: 'right', render: (r) => `${fmt(r.current_stock)} ${r.unit}` },
                { key: 'servings_possible', header: 'Cups it supports', align: 'right', render: (r) => fmt(r.servings_possible) },
              ]}
            />
            <p className="muted">Cups we can make: <strong>{fmt(lowest)}</strong></p>
          </div>
        )}
      </Loading>
    </>
  );
}
