import { useEffect, useState } from 'react';
import {
  Package,
  CheckCircle,
  AlertTriangle,
  XCircle,
  DollarSign,
  TrendingUp,
  FolderOpen,
  Tag,
  Loader2,
} from 'lucide-react';
import { getDashboardStats } from '../api';
import type { DashboardStats as DashboardStatsType } from '../types';

const statsMeta = [
  {
    label: 'Total Items',
    icon: Package,
    color: 'text-blue-400',
    bgColor: 'bg-blue-500/10',
  },
  {
    label: 'In Stock',
    value: '982',
    icon: CheckCircle,
    color: 'text-green-400',
    bgColor: 'bg-green-500/10',
  },
  {
    label: 'Low Stock',
    value: '156',
    icon: AlertTriangle,
    color: 'text-amber-400',
    bgColor: 'bg-amber-500/10',
  },
  {
    label: 'Out of Stock',
    value: '109',
    icon: XCircle,
    color: 'text-red-400',
    bgColor: 'bg-red-500/10',
  },
  {
    label: 'Total Value',
    value: '$284,500',
    icon: DollarSign,
    color: 'text-emerald-400',
    bgColor: 'bg-emerald-500/10',
  },
  {
    label: 'Total Cost',
    value: '$168,340',
    icon: TrendingUp,
    color: 'text-cyan-400',
    bgColor: 'bg-cyan-500/10',
  },
  {
    label: 'Inventories',
    value: '3',
    icon: FolderOpen,
    color: 'text-purple-400',
    bgColor: 'bg-purple-500/10',
  },
  {
    label: 'Categories',
    value: '12',
    icon: Tag,
    color: 'text-rose-400',
    bgColor: 'bg-rose-500/10',
  },
];

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStatsType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;

    async function loadStats() {
      try {
        const data = await getDashboardStats();
        if (isMounted) {
          setStats(data);
        }
      } catch (error) {
        if (isMounted) {
          setError(error instanceof Error ? error.message : 'Failed to load dashboard');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadStats();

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

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Dashboard</h1>
          <p className="text-slate-400 mt-1">Overview of your inventory</p>
        </div>
      </div>

      {error ? (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      ) : null}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statsMeta.map((stat) => {
          const valueMap: Record<string, string> = {
            'Total Items': stats?.total_items.toLocaleString() ?? '0',
            'In Stock': stats?.in_stock.toLocaleString() ?? '0',
            'Low Stock': stats?.low_stock.toLocaleString() ?? '0',
            'Out of Stock': stats?.out_of_stock.toLocaleString() ?? '0',
            'Total Value': stats
              ? stats.total_value.toLocaleString(undefined, { style: 'currency', currency: 'USD' })
              : '$0.00',
            'Total Cost': stats
              ? stats.total_cost.toLocaleString(undefined, { style: 'currency', currency: 'USD' })
              : '$0.00',
            Inventories: stats?.inventory_count.toLocaleString() ?? '0',
            Categories: stats?.category_count.toLocaleString() ?? '0',
          };

          return (
            <div
              key={stat.label}
              className="bg-slate-900 border border-slate-800 rounded-xl p-6 hover:shadow-lg hover:shadow-slate-900/50 transition-shadow duration-200"
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`p-3 rounded-lg ${stat.bgColor}`}>
                  <stat.icon className={`w-6 h-6 ${stat.color}`} />
                </div>
              </div>
              <div>
                <p className="text-sm text-slate-400">{stat.label}</p>
                <p className="text-2xl font-bold text-white mt-1">{valueMap[stat.label]}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
