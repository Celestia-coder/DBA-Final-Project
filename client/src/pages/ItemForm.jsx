// Create a new item, or edit an item's details. Quantity is never typed here: only Stock In changes it.
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, get } from '../api.js';
import { useQuery } from '../useQuery.js';
import ErrorBox from '../components/ErrorBox.jsx';
import Loading from '../components/Loading.jsx';
import PageHeader from '../components/PageHeader.jsx';
import { useToast } from '../components/Toast.jsx';

export default function ItemForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();

  const lookups = useQuery(async () => {
    const [categories, units, item] = await Promise.all([
      get('/categories'),
      get('/units'),
      editing ? get(`/items/${id}`) : null,
    ]);
    return { categories, units, item };
  }, [id]);

  const [form, setForm] = useState({ itemName: '', description: '', categoryId: '', unitId: '', minimumStockLevel: 0 });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const item = lookups.data?.item;
    if (item) {
      setForm({
        itemName: item.item_name,
        description: item.description || '',
        categoryId: item.category_id,
        unitId: item.unit_id,
        minimumStockLevel: item.minimum_stock_level,
      });
    }
  }, [lookups.data]);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const body = {
      itemName: form.itemName,
      description: form.description,
      categoryId: Number(form.categoryId),
      unitId: Number(form.unitId),
      minimumStockLevel: Number(form.minimumStockLevel),
    };
    try {
      if (editing) {
        await api(`/items/${id}`, { method: 'PUT', body });
        toast('Item updated.');
        navigate(`/inventory/${id}`);
      } else {
        const { data } = await api('/items', { method: 'POST', body });
        toast(`Item created (id ${data.itemId}).`);
        navigate(`/inventory/${data.itemId}`);
      }
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  const unit = lookups.data?.units.find((u) => String(u.unit_id) === String(form.unitId));

  return (
    <>
      <PageHeader title={editing ? 'Edit item' : 'Add item'}
        subtitle={editing ? 'Change the details. The quantity changes only through Stock In and Stock Out.' : 'A new item starts with quantity 0. Use Stock In to add its first delivery.'}>
        <Link className="btn" to={editing ? `/inventory/${id}` : '/inventory'}>Cancel</Link>
      </PageHeader>
      <Loading query={lookups}>
        {lookups.data && (
          <form className="card form" onSubmit={submit}>
            <ErrorBox error={error} onClose={() => setError(null)} />
            <label className="field">
              <span>Item name</span>
              <input value={form.itemName} onChange={set('itemName')} required maxLength={100} />
            </label>
            <label className="field">
              <span>Description</span>
              <input value={form.description} onChange={set('description')} maxLength={255} />
            </label>
            <label className="field">
              <span>Category</span>
              <select value={form.categoryId} onChange={set('categoryId')} required>
                <option value="">Choose a category</option>
                {lookups.data.categories.map((c) => <option key={c.category_id} value={c.category_id}>{c.category_name}</option>)}
              </select>
            </label>
            <label className="field">
              <span>Unit</span>
              <select value={form.unitId} onChange={set('unitId')} required disabled={editing}>
                <option value="">Choose a unit</option>
                {lookups.data.units.map((u) => <option key={u.unit_id} value={u.unit_id}>{u.unit_name} ({u.abbreviation})</option>)}
              </select>
              {editing && <span className="field-hint">The unit cannot be changed once an item exists.</span>}
            </label>
            <label className="field">
              <span>Minimum stock level{unit ? ` (${unit.abbreviation})` : ''}</span>
              <input type="number" min="0" step="1" value={form.minimumStockLevel} onChange={set('minimumStockLevel')} required />
              <span className="field-hint">The item shows as LOW STOCK when it reaches this amount.</span>
            </label>
            <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving...' : editing ? 'Save changes' : 'Create item'}</button>
          </form>
        )}
      </Loading>
    </>
  );
}
