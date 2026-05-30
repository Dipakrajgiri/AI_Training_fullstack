import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronRight, Loader2, Package, PencilLine, Plus, Trash2 } from 'lucide-react';
import { createItem, deleteItem, getCategories, getInventory, getItems, updateItem } from '../api';
import ConfirmDialog from '../components/ConfirmDialog';
import FeedbackBanner from '../components/FeedbackBanner';
import FormField from '../components/FormField';
import Modal from '../components/Modal';
import type { Category, Inventory, Item } from '../types';

type ItemFormState = {
  name: string;
  sku: string;
  category_id: string;
  quantity: string;
  min_stock: string;
  price: string;
  cost: string;
  supplier: string;
  unit: string;
  status: Item['status'];
  image: string;
};

const emptyForm = (categoryId = ''): ItemFormState => ({
  name: '',
  sku: '',
  category_id: categoryId,
  quantity: '0',
  min_stock: '0',
  price: '0',
  cost: '0',
  supplier: '',
  unit: 'pieces',
  status: 'in-stock',
  image: '',
});

function StatusBadge({ status }: { status: Item['status'] }) {
  const config = {
    'in-stock': { label: 'In Stock', className: 'bg-green-500/20 text-green-400' },
    'low-stock': { label: 'Low Stock', className: 'bg-amber-500/20 text-amber-400' },
    'out-of-stock': { label: 'Out of Stock', className: 'bg-red-500/20 text-red-400' },
  };

  const { label, className } = config[status];

  return <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${className}`}>{label}</span>;
}

export default function CategoryDetail() {
  const { invId, catId } = useParams();
  const [inventory, setInventory] = useState<Inventory | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Item | null>(null);
  const [editingItem, setEditingItem] = useState<Item | null>(null);
  const [formState, setFormState] = useState<ItemFormState>(emptyForm());
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void loadCategory();
  }, [invId, catId]);

  async function loadCategory() {
    if (!invId || !catId) {
      setError('Category not found');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const [inventoryData, categoryData, itemsData] = await Promise.all([
        getInventory(invId),
        getCategories(invId),
        getItems({ cat_id: catId }),
      ]);
      setInventory(inventoryData);
      setCategories(categoryData);
      setItems(itemsData);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Failed to load category');
    } finally {
      setLoading(false);
    }
  }

  function openCreateModal() {
    setEditingItem(null);
    setFormState(emptyForm(catId ?? ''));
    setFormOpen(true);
  }

  function openEditModal(item: Item) {
    setEditingItem(item);
    setFormState({
      name: item.name,
      sku: item.sku,
      category_id: item.category_id,
      quantity: String(item.quantity),
      min_stock: String(item.min_stock),
      price: String(item.price),
      cost: String(item.cost),
      supplier: item.supplier ?? '',
      unit: item.unit,
      status: item.status,
      image: item.image ?? '',
    });
    setFormOpen(true);
  }

  async function handleSave(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError('');

    const payload = {
      name: formState.name,
      sku: formState.sku,
      category_id: formState.category_id,
      quantity: Number(formState.quantity) || 0,
      min_stock: Number(formState.min_stock) || 0,
      price: Number(formState.price) || 0,
      cost: Number(formState.cost) || 0,
      supplier: formState.supplier || undefined,
      unit: formState.unit,
      status: formState.status,
      image: formState.image || undefined,
    };

    try {
      if (editingItem) {
        await updateItem(editingItem.id, payload);
      } else {
        await createItem(payload);
      }

      setFormOpen(false);
      setEditingItem(null);
      setFormState(emptyForm(catId ?? ''));
      await loadCategory();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Failed to save item');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) {
      return;
    }

    setError('');

    try {
      await deleteItem(deleteTarget.id);
      setDeleteTarget(null);
      await loadCategory();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Failed to delete item');
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-slate-400">
        <Loader2 className="w-6 h-6 animate-spin" />
      </div>
    );
  }

  const currentCategory = categories.find((entry) => entry.id === catId) ?? null;
  const categoryOptions = categories.length > 0 ? categories : currentCategory ? [currentCategory] : [];

  return (
    <div className="space-y-6">
      <nav className="flex items-center gap-2 text-sm text-slate-400">
        <Link to="/inventories" className="hover:text-white transition-colors duration-200">
          Inventories
        </Link>
        <ChevronRight className="w-4 h-4" />
        <Link to={`/inventories/${invId}`} className="hover:text-white transition-colors duration-200">
          {inventory?.name ?? 'Unknown Inventory'}
        </Link>
        <ChevronRight className="w-4 h-4" />
        <span className="text-white font-medium">{currentCategory?.name ?? 'Unknown Category'}</span>
      </nav>

      {error ? <FeedbackBanner variant="error">{error}</FeedbackBanner> : null}

      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">{currentCategory?.name ?? 'Unknown Category'}</h1>
          <p className="text-slate-400 mt-1">{items.length} items</p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="flex items-center gap-2 bg-indigo-600 text-white font-medium py-2.5 px-4 rounded-lg transition-all duration-200 shadow-lg shadow-indigo-500/20 hover:bg-indigo-700"
        >
          <Plus className="w-5 h-5" />
          New Item
        </button>
      </div>

      {items.length > 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-slate-800/50 border-b border-slate-800">
                  <th className="text-left px-4 py-3 text-sm font-medium text-slate-400">Name</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-slate-400">SKU</th>
                  <th className="text-right px-4 py-3 text-sm font-medium text-slate-400">Qty</th>
                  <th className="text-right px-4 py-3 text-sm font-medium text-slate-400">Min Stock</th>
                  <th className="text-right px-4 py-3 text-sm font-medium text-slate-400">Price</th>
                  <th className="text-right px-4 py-3 text-sm font-medium text-slate-400">Cost</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-slate-400">Supplier</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-slate-400">Unit</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-slate-400">Status</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-slate-400">Last Updated</th>
                  <th className="text-right px-4 py-3 text-sm font-medium text-slate-400">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-800/30 transition-colors duration-200">
                    <td className="px-4 py-4 text-sm text-white font-medium">{item.name}</td>
                    <td className="px-4 py-4 text-sm text-slate-400 font-mono">{item.sku}</td>
                    <td className="px-4 py-4 text-sm text-white text-right">{item.quantity.toLocaleString()}</td>
                    <td className="px-4 py-4 text-sm text-slate-400 text-right">{item.min_stock}</td>
                    <td className="px-4 py-4 text-sm text-white text-right">${item.price.toFixed(2)}</td>
                    <td className="px-4 py-4 text-sm text-slate-400 text-right">${item.cost.toFixed(2)}</td>
                    <td className="px-4 py-4 text-sm text-slate-400">{item.supplier ?? '-'}</td>
                    <td className="px-4 py-4 text-sm text-slate-400 capitalize">{item.unit}</td>
                    <td className="px-4 py-4">
                      <StatusBadge status={item.status} />
                    </td>
                    <td className="px-4 py-4 text-sm text-slate-400">
                      {new Date(item.last_updated).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-300 transition-colors duration-200 hover:bg-slate-800 hover:text-white"
                        >
                          <PencilLine className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-500/30 px-3 py-2 text-xs font-medium text-red-300 transition-colors duration-200 hover:bg-red-500/10 hover:text-red-200"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-12 flex flex-col items-center justify-center text-center">
          <div className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center mb-4">
            <Package className="w-8 h-8 text-slate-500" />
          </div>
          <h3 className="text-lg font-semibold text-white mb-2">No items yet</h3>
          <p className="text-slate-400 text-center max-w-sm mb-6">
            Create the first item for this category to start tracking stock.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="flex items-center gap-2 bg-indigo-600 text-white font-medium py-2.5 px-4 rounded-lg transition-all duration-200 shadow-lg shadow-indigo-500/20 hover:bg-indigo-700"
          >
            <Plus className="w-5 h-5" />
            New Item
          </button>
        </div>
      )}

      {formOpen ? (
        <Modal title={editingItem ? 'Edit Item' : 'New Item'} onClose={() => setFormOpen(false)}>
          <form className="grid gap-5 sm:grid-cols-2" onSubmit={handleSave}>
            <FormField id="item-name" label="Name" required>
              <input
                id="item-name"
                type="text"
                value={formState.name}
                onChange={(event) => setFormState((current) => ({ ...current, name: event.target.value }))}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white placeholder-slate-500 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="Ballpoint Pens (Box)"
                required
              />
            </FormField>

            <FormField id="item-sku" label="SKU" required>
              <input
                id="item-sku"
                type="text"
                value={formState.sku}
                onChange={(event) => setFormState((current) => ({ ...current, sku: event.target.value }))}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white placeholder-slate-500 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="OPS-BP-001"
                required
              />
            </FormField>

            <FormField id="item-category" label="Category" required>
              <select
                id="item-category"
                value={formState.category_id}
                onChange={(event) => setFormState((current) => ({ ...current, category_id: event.target.value }))}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white focus:border-transparent focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              >
                {categoryOptions.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField id="item-quantity" label="Quantity" required>
              <input
                id="item-quantity"
                type="number"
                min="0"
                value={formState.quantity}
                onChange={(event) => setFormState((current) => ({ ...current, quantity: event.target.value }))}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white placeholder-slate-500 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />
            </FormField>

            <FormField id="item-min-stock" label="Min Stock" required>
              <input
                id="item-min-stock"
                type="number"
                min="0"
                value={formState.min_stock}
                onChange={(event) => setFormState((current) => ({ ...current, min_stock: event.target.value }))}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white placeholder-slate-500 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />
            </FormField>

            <FormField id="item-price" label="Price" required>
              <input
                id="item-price"
                type="number"
                min="0"
                step="0.01"
                value={formState.price}
                onChange={(event) => setFormState((current) => ({ ...current, price: event.target.value }))}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white placeholder-slate-500 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />
            </FormField>

            <FormField id="item-cost" label="Cost" required>
              <input
                id="item-cost"
                type="number"
                min="0"
                step="0.01"
                value={formState.cost}
                onChange={(event) => setFormState((current) => ({ ...current, cost: event.target.value }))}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white placeholder-slate-500 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />
            </FormField>

            <FormField id="item-supplier" label="Supplier">
              <input
                id="item-supplier"
                type="text"
                value={formState.supplier}
                onChange={(event) => setFormState((current) => ({ ...current, supplier: event.target.value }))}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white placeholder-slate-500 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="OfficePro Inc."
              />
            </FormField>

            <FormField id="item-unit" label="Unit" required>
              <input
                id="item-unit"
                type="text"
                value={formState.unit}
                onChange={(event) => setFormState((current) => ({ ...current, unit: event.target.value }))}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white placeholder-slate-500 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="pieces"
                required
              />
            </FormField>

            <FormField id="item-status" label="Status" required>
              <select
                id="item-status"
                value={formState.status}
                onChange={(event) => setFormState((current) => ({ ...current, status: event.target.value as Item['status'] }))}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white focus:border-transparent focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              >
                <option value="in-stock">In Stock</option>
                <option value="low-stock">Low Stock</option>
                <option value="out-of-stock">Out of Stock</option>
              </select>
            </FormField>

            <FormField id="item-image" label="Image URL">
              <input
                id="item-image"
                type="text"
                value={formState.image}
                onChange={(event) => setFormState((current) => ({ ...current, image: event.target.value }))}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white placeholder-slate-500 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="https://..."
              />
            </FormField>

            <div className="sm:col-span-2 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-300 transition-colors duration-200 hover:bg-slate-800 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition-colors duration-200 hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-indigo-600/50"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                {editingItem ? 'Save Changes' : 'Create Item'}
              </button>
            </div>
          </form>
        </Modal>
      ) : null}

      {deleteTarget ? (
        <ConfirmDialog
          title="Delete Item"
          message={`Delete ${deleteTarget.name}? This cannot be undone.`}
          confirmLabel="Delete"
          destructive
          onConfirm={handleDelete}
          onClose={() => setDeleteTarget(null)}
        />
      ) : null}
    </div>
  );
}
