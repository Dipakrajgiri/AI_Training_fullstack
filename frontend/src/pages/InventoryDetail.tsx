import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FolderOpen, Loader2, Package, PencilLine, Plus, ChevronRight, Trash2 } from 'lucide-react';
import { createCategory, deleteCategory, getCategories, getInventory, updateCategory } from '../api';
import ConfirmDialog from '../components/ConfirmDialog';
import FeedbackBanner from '../components/FeedbackBanner';
import FormField from '../components/FormField';
import Modal from '../components/Modal';
import type { Category, Inventory } from '../types';

type CategoryFormState = {
  name: string;
  description: string;
};

const emptyForm: CategoryFormState = {
  name: '',
  description: '',
};

export default function InventoryDetail() {
  const { invId } = useParams();
  const [inventory, setInventory] = useState<Inventory | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [formState, setFormState] = useState<CategoryFormState>(emptyForm);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void loadInventory();
  }, [invId]);

  async function loadInventory() {
    if (!invId) {
      setError('Inventory not found');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const [inventoryData, categoryData] = await Promise.all([getInventory(invId), getCategories(invId)]);
      setInventory(inventoryData);
      setCategories(categoryData);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Failed to load inventory');
    } finally {
      setLoading(false);
    }
  }

  function openCreateModal() {
    setEditingCategory(null);
    setFormState(emptyForm);
    setFormOpen(true);
  }

  function openEditModal(category: Category) {
    setEditingCategory(category);
    setFormState({
      name: category.name,
      description: category.description ?? '',
    });
    setFormOpen(true);
  }

  async function handleSave(event: FormEvent) {
    event.preventDefault();
    if (!invId) {
      return;
    }

    setSaving(true);
    setError('');

    try {
      if (editingCategory) {
        await updateCategory(invId, editingCategory.id, formState.name, formState.description || undefined);
      } else {
        await createCategory(invId, formState.name, formState.description || undefined);
      }

      setFormOpen(false);
      setEditingCategory(null);
      setFormState(emptyForm);
      await loadInventory();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Failed to save category');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!invId || !deleteTarget) {
      return;
    }

    setError('');

    try {
      await deleteCategory(invId, deleteTarget.id);
      setDeleteTarget(null);
      await loadInventory();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Failed to delete category');
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-slate-400">
        <Loader2 className="w-6 h-6 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <nav className="flex items-center gap-2 text-sm text-slate-400">
        <Link to="/inventories" className="hover:text-white transition-colors duration-200">
          Inventories
        </Link>
        <ChevronRight className="w-4 h-4" />
        <span className="text-white font-medium">{inventory?.name ?? 'Unknown Inventory'}</span>
      </nav>

      {error ? <FeedbackBanner variant="error">{error}</FeedbackBanner> : null}

      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">{inventory?.name ?? 'Unknown Inventory'}</h1>
          <p className="text-slate-400 mt-1">
            {categories.length} categories{inventory?.description ? ` • ${inventory.description}` : ''}
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="flex items-center gap-2 bg-indigo-600 text-white font-medium py-2.5 px-4 rounded-lg transition-all duration-200 shadow-lg shadow-indigo-500/20 hover:bg-indigo-700"
        >
          <Plus className="w-5 h-5" />
          New Category
        </button>
      </div>

      {categories.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {categories.map((category) => (
            <div
              key={category.id}
              className="bg-slate-900 border border-slate-800 rounded-xl p-6 hover:shadow-lg hover:shadow-slate-900/50 hover:border-cyan-500/50 transition-all duration-200 group"
            >
              <div className="flex items-start justify-between mb-4 gap-3">
                <Link
                  to={`/inventories/${invId}/${category.id}`}
                  className="p-3 rounded-lg bg-cyan-500/10 group-hover:bg-cyan-500/20 transition-colors duration-200"
                  aria-label={`Open ${category.name}`}
                >
                  <FolderOpen className="w-6 h-6 text-cyan-400" />
                </Link>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditModal(category)}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-sm font-medium text-slate-300 transition-colors duration-200 hover:bg-slate-800 hover:text-white"
                  >
                    <PencilLine className="w-4 h-4" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(category)}
                    className="inline-flex items-center gap-2 rounded-lg border border-red-500/30 px-3 py-2 text-sm font-medium text-red-300 transition-colors duration-200 hover:bg-red-500/10 hover:text-red-200"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete
                  </button>
                </div>
              </div>

              <Link to={`/inventories/${invId}/${category.id}`}>
                <h3 className="text-lg font-semibold text-white mb-2 group-hover:text-cyan-300 transition-colors duration-200">
                  {category.name}
                </h3>
              </Link>
              <p className="text-sm text-slate-400 mb-4 line-clamp-2">
                {category.description || 'No description provided.'}
              </p>

              <div className="flex items-center gap-2 text-sm text-slate-400">
                <Package className="w-4 h-4" />
                <span>{category.item_count} items</span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-12 flex flex-col items-center justify-center text-center">
          <div className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center mb-4">
            <FolderOpen className="w-8 h-8 text-slate-500" />
          </div>
          <h3 className="text-lg font-semibold text-white mb-2">No categories yet</h3>
          <p className="text-slate-400 text-center max-w-sm mb-6">
            Create your first category to begin organizing items inside this inventory.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="flex items-center gap-2 bg-indigo-600 text-white font-medium py-2.5 px-4 rounded-lg transition-all duration-200 shadow-lg shadow-indigo-500/20 hover:bg-indigo-700"
          >
            <Plus className="w-5 h-5" />
            New Category
          </button>
        </div>
      )}

      {formOpen ? (
        <Modal title={editingCategory ? 'Edit Category' : 'New Category'} onClose={() => setFormOpen(false)}>
          <form className="space-y-5" onSubmit={handleSave}>
            <FormField id="category-name" label="Name" required hint="Use the category name shown in the inventory.">
              <input
                id="category-name"
                type="text"
                value={formState.name}
                onChange={(event) => setFormState((current) => ({ ...current, name: event.target.value }))}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white placeholder-slate-500 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="Office Supplies"
                required
              />
            </FormField>

            <FormField id="category-description" label="Description" hint="Optional. Add a short note about this category.">
              <textarea
                id="category-description"
                rows={4}
                value={formState.description}
                onChange={(event) => setFormState((current) => ({ ...current, description: event.target.value }))}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white placeholder-slate-500 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="General office consumables"
              />
            </FormField>

            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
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
                {editingCategory ? 'Save Changes' : 'Create Category'}
              </button>
            </div>
          </form>
        </Modal>
      ) : null}

      {deleteTarget ? (
        <ConfirmDialog
          title="Delete Category"
          message={`Delete ${deleteTarget.name}? This will also remove its items.`}
          confirmLabel="Delete"
          destructive
          onConfirm={handleDelete}
          onClose={() => setDeleteTarget(null)}
        />
      ) : null}
    </div>
  );
}
