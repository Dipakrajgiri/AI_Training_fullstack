import { useEffect, useState } from 'react';
import { Search, Inbox, Loader2 } from 'lucide-react';
import { getCategories, getInventories, getItems } from '../api';
import type { Item } from '../types';

type ItemStatus = Item['status'];

function StatusBadge({ status }: { status: ItemStatus }) {
  const config = {
    'in-stock': { label: 'In Stock', className: 'bg-green-500/20 text-green-400' },
    'low-stock': { label: 'Low Stock', className: 'bg-amber-500/20 text-amber-400' },
    'out-of-stock': { label: 'Out of Stock', className: 'bg-red-500/20 text-red-400' },
  };

  const { label, className } = config[status];

  return (
    <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${className}`}>
      {label}
    </span>
  );
}

export default function Items() {
  const [search, setSearch] = useState('');
  const [items, setItems] = useState<Item[]>([]);
  const [inventoryNames, setInventoryNames] = useState<Record<string, string>>({});
  const [categoryNames, setCategoryNames] = useState<Record<string, string>>({});
  const [categoryInventoryIds, setCategoryInventoryIds] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;

    async function loadItems() {
      try {
        const [itemsData, inventoriesData] = await Promise.all([getItems(), getInventories()]);
        const categoryResults = await Promise.all(
          inventoriesData.map(async (inventory) => ({
            inventory,
            categories: await getCategories(inventory.id),
          }))
        );

        const inventoryMap: Record<string, string> = {};
        const categoryMap: Record<string, string> = {};
        const categoryInventoryMap: Record<string, string> = {};

        inventoriesData.forEach((inventory) => {
          inventoryMap[inventory.id] = inventory.name;
        });

        categoryResults.forEach(({ inventory, categories }) => {
          categories.forEach((category) => {
            categoryMap[category.id] = category.name;
            categoryInventoryMap[category.id] = inventory.id;
          });
        });

        if (isMounted) {
          setItems(itemsData);
          setInventoryNames(inventoryMap);
          setCategoryNames(categoryMap);
          setCategoryInventoryIds(categoryInventoryMap);
        }
      } catch (error) {
        if (isMounted) {
          setError(error instanceof Error ? error.message : 'Failed to load items');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadItems();

    return () => {
      isMounted = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-slate-400">
        <Loader2 className="w-6 h-6 animate-spin" />
      </div>
    );
  }

  const filteredItems = items.filter(
    (item) =>
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      item.sku.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">All Items</h1>
          <p className="text-slate-400 mt-1">{filteredItems.length} items across all inventories</p>
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-10 pr-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-200"
            placeholder="Search by name or SKU..."
          />
        </div>
      </div>

      {error ? (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      ) : null}

      {/* Items Table or Empty State */}
      {filteredItems.length > 0 ? (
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
                  <th className="text-left px-4 py-3 text-sm font-medium text-slate-400">Inventory</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-slate-400">Category</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-slate-400">Last Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {filteredItems.map((item) => (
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
                      {inventoryNames[categoryInventoryIds[item.category_id]] ?? 'Unknown'}
                    </td>
                    <td className="px-4 py-4 text-sm text-slate-400">
                      {categoryNames[item.category_id] ?? 'Unknown'}
                    </td>
                    <td className="px-4 py-4 text-sm text-slate-400">
                      {new Date(item.last_updated).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-12 flex flex-col items-center justify-center">
          <div className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center mb-4">
            <Inbox className="w-8 h-8 text-slate-500" />
          </div>
          <h3 className="text-lg font-semibold text-white mb-2">No items found</h3>
          <p className="text-slate-400 text-center max-w-sm">
            No items match your search criteria. Try adjusting your search terms.
          </p>
        </div>
      )}
    </div>
  );
}
