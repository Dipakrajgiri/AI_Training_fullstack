import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, FolderOpen, Loader2, Package, PencilLine, Plus, Tag, Trash2 } from 'lucide-react';
import { createInventory, deleteInventory, getInventories, updateInventory } from '../api';
import ConfirmDialog from '../components/ConfirmDialog';
import FeedbackBanner from '../components/FeedbackBanner';
import FormField from '../components/FormField';
import Modal from '../components/Modal';
import type { Inventory } from '../types';

type InventoryFormState = {
  name: string;
  description: string;
};

const emptyForm: InventoryFormState = {
  name: '',
  description: '',
};

export default function Inventories() {
  const [inventories, setInventories] = useState<Inventory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Inventory | null>(null);
  const [editingInventory, setEditingInventory] = useState<Inventory | null>(null);
  const [formState, setFormState] = useState<InventoryFormState>(emptyForm);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void loadInventories();
  }, []);

  async function loadInventories() {
    setLoading(true);
    setError('');

    try {
      const data = await getInventories();
      setInventories(data);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Failed to load inventories');
    } finally {
      setLoading(false);
    }
  }

  function openCreateModal() {
    setEditingInventory(null);
    setFormState(emptyForm);
    setFormOpen(true);
  }

  function openEditModal(inventory: Inventory) {
    setEditingInventory(inventory);
    setFormState({
      name: inventory.name,
      description: inventory.description ?? '',
    });
    setFormOpen(true);
  }

  async function handleSave(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError('');

    try {
      if (editingInventory) {
        await updateInventory(editingInventory.id, formState.name, formState.description || undefined);
      } else {
        await createInventory(formState.name, formState.description || undefined);
      }

      setFormOpen(false);
      setEditingInventory(null);
      setFormState(emptyForm);
      await loadInventories();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Failed to save inventory');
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
      await deleteInventory(deleteTarget.id);
      setDeleteTarget(null);
      await loadInventories();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Failed to delete inventory');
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
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Inventories</h1>
          <p className="text-slate-400 mt-1">Manage your inventory locations</p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="flex items-center gap-2 bg-indigo-600 text-white font-medium py-2.5 px-4 rounded-lg transition-all duration-200 shadow-lg shadow-indigo-500/20 hover:bg-indigo-700"
        >
          <Plus className="w-5 h-5" />
          New Inventory
        </button>
      </div>

      {error ? <FeedbackBanner variant="error">{error}</FeedbackBanner> : null}

      {inventories.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {inventories.map((inventory) => (
            <div
              key={inventory.id}
              className="bg-slate-900 border border-slate-800 rounded-xl p-6 hover:shadow-lg hover:shadow-slate-900/50 hover:border-indigo-500/50 transition-all duration-200 group"
            >
              <div className="flex items-start justify-between gap-3 mb-4">
                <Link
                  to={`/inventories/${inventory.id}`}
                  className="p-3 rounded-lg bg-indigo-500/10 group-hover:bg-indigo-500/20 transition-colors duration-200"
                  aria-label={`Open ${inventory.name}`}
                >
                  <Package className="w-6 h-6 text-indigo-400" />
                </Link>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditModal(inventory)}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-sm font-medium text-slate-300 transition-colors duration-200 hover:bg-slate-800 hover:text-white"
                  >
                    <PencilLine className="w-4 h-4" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(inventory)}
                    className="inline-flex items-center gap-2 rounded-lg border border-red-500/30 px-3 py-2 text-sm font-medium text-red-300 transition-colors duration-200 hover:bg-red-500/10 hover:text-red-200"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete
                  </button>
                </div>
              </div>

              <Link to={`/inventories/${inventory.id}`}>
                <h3 className="text-lg font-semibold text-white mb-2 group-hover:text-indigo-300 transition-colors duration-200">
                  {inventory.name}
                </h3>
              </Link>
              <p className="text-sm text-slate-400 mb-4 line-clamp-2">
                {inventory.description || 'No description provided.'}
              </p>

              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-slate-400">
                  <Tag className="w-4 h-4" />
                  <span>{inventory.category_count} categories</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-slate-400">
                  <FolderOpen className="w-4 h-4" />
                  <span>{inventory.item_count} items</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-slate-400">
                  <Calendar className="w-4 h-4" />
                  <span>Created {new Date(inventory.created_at).toLocaleDateString()}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-12 flex flex-col items-center justify-center text-center">
          <div className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center mb-4">
            <Package className="w-8 h-8 text-slate-500" />
          </div>
          <h3 className="text-lg font-semibold text-white mb-2">No inventories yet</h3>
          <p className="text-slate-400 text-center max-w-sm mb-6">
            Create your first inventory location to start organizing categories and items.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="flex items-center gap-2 bg-indigo-600 text-white font-medium py-2.5 px-4 rounded-lg transition-all duration-200 shadow-lg shadow-indigo-500/20 hover:bg-indigo-700"
          >
            <Plus className="w-5 h-5" />
            New Inventory
          </button>
        </div>
      )}

      {formOpen ? (
        <Modal title={editingInventory ? 'Edit Inventory' : 'New Inventory'} onClose={() => setFormOpen(false)}>
          <form className="space-y-5" onSubmit={handleSave}>
            <FormField id="inventory-name" label="Name" required hint="Use a short, descriptive location name.">
              <input
                id="inventory-name"
                type="text"
                value={formState.name}
                onChange={(event) => setFormState((current) => ({ ...current, name: event.target.value }))}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white placeholder-slate-500 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="Warehouse A"
                required
              />
            </FormField>

            <FormField id="inventory-description" label="Description" hint="Optional. Add a short note about the inventory.">
              <textarea
                id="inventory-description"
                rows={4}
                value={formState.description}
                onChange={(event) => setFormState((current) => ({ ...current, description: event.target.value }))}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white placeholder-slate-500 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="Main warehouse inventory for general merchandise"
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
                {editingInventory ? 'Save Changes' : 'Create Inventory'}
              </button>
            </div>
          </form>
        </Modal>
      ) : null}

      {deleteTarget ? (
        <ConfirmDialog
          title="Delete Inventory"
          message={`Delete ${deleteTarget.name}? This will also remove its categories and items.`}
          confirmLabel="Delete"
          destructive
          onConfirm={handleDelete}
          onClose={() => setDeleteTarget(null)}
        />
      ) : null}
    </div>
  );
}
