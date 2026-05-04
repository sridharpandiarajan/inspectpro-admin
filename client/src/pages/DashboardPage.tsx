import {
  Users,
  FolderKanban,
  Camera,
  TrendingUp,
  Image as ImageIcon,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAnalytics } from '../hooks/queries';
import { useAuth } from '../context/AuthContext';
import StatCard from '../components/StatCard';
import SectionCard from '../components/SectionCard';
import EmptyState from '../components/EmptyState';

export default function DashboardPage() {
  const { user } = useAuth();
  const { data, isLoading, error, refetch, isFetching } = useAnalytics();

  return (
    <div>
      {/* ─── Header ─── */}
      <div className="mb-6 sm:mb-8 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900 mb-1">
            Dashboard
          </h1>
          <p className="text-xs sm:text-sm text-gray-600 truncate">
            Welcome back, <span className="font-medium">{user?.email}</span>
          </p>
        </div>

        <button
          onClick={() => refetch()}
          disabled={isFetching}
          className="self-start sm:self-auto inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shrink-0"
        >
          <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />
          <motion.span
            initial={false}
            animate={{ width: 'auto', opacity: 1 }}
            className="overflow-hidden whitespace-nowrap"
          >
            <AnimatePresence mode="wait">
              <motion.span
                key={isFetching ? 'fetching' : 'idle'}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                transition={{ duration: 0.15 }}
              >
                {isFetching ? 'Refreshing' : 'Refresh'}
              </motion.span>
            </AnimatePresence>
          </motion.span>
        </button>
      </div>

      {/* ─── Loading ─── */}
      {isLoading && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="bg-white rounded-2xl border border-gray-200 p-4 sm:p-5 h-24 sm:h-28 animate-pulse"
            >
              <div className="h-3 bg-gray-200 rounded w-20 mb-3"></div>
              <div className="h-7 bg-gray-200 rounded w-16"></div>
            </div>
          ))}
        </div>
      )}

      {/* ─── Error ─── */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-4 sm:p-5 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div className="min-w-0">
            <p className="text-sm font-medium text-red-900">
              Failed to load analytics
            </p>
            <p className="text-xs text-red-700 mt-1 break-words">
              {(error as Error).message}
            </p>
          </div>
        </div>
      )}

      {/* ─── Data ─── */}
      {data && (
        <div className="space-y-4 sm:space-y-6">
          {/* Stat cards — 2 cols on phones, 4 on desktop */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <StatCard
              label="Users"
              value={data.users.total}
              hint={`${data.users.admins} admin${data.users.admins === 1 ? '' : 's'} • ${data.users.disabled} disabled`}
              icon={Users}
              iconColor="bg-blue-50 text-blue-600"
            />
            <StatCard
              label="Projects"
              value={data.projects.total}
              hint="across all users"
              icon={FolderKanban}
              iconColor="bg-purple-50 text-purple-600"
            />
            <StatCard
              label="Inspections"
              value={data.inspections.total}
              hint={`${Math.round(data.inspections.syncedRatio * 100)}% synced`}
              icon={Camera}
              iconColor="bg-emerald-50 text-emerald-600"
            />
            <StatCard
              label="Active (7d)"
              value={data.users.activeLast7Days}
              hint={`${data.inspections.last7Days} new inspections`}
              icon={TrendingUp}
              iconColor="bg-amber-50 text-amber-600"
            />
          </div>

          {/* Two-column section — stacks on mobile */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Recent inspections */}
            <div className="lg:col-span-2">
              <SectionCard
                title="Recent inspections"
                description="Last 5 captures across all users"
              >
                {data.recentInspections.length === 0 ? (
                  <EmptyState
                    icon={<ImageIcon className="w-5 h-5" />}
                    title="No inspections yet"
                  />
                ) : (
                  <ul className="divide-y divide-gray-100 -mx-2">
                    {data.recentInspections.map((i) => (
                      <li
                        key={i.id}
                        className="flex items-start gap-3 px-2 py-3"
                      >
                        {/* Thumbnail */}
                        <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg bg-gray-100 overflow-hidden shrink-0">
                          {i.imageUrl ? (
                            <img
                              src={i.imageUrl}
                              alt=""
                              className="w-full h-full object-cover"
                              referrerPolicy="no-referrer"
                              loading="lazy"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <ImageIcon className="w-5 h-5 text-gray-400" />
                            </div>
                          )}
                        </div>

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 truncate">
                            {i.level} • {i.object}
                          </p>
                          <p className="text-xs text-gray-500 truncate">
                            {i.ownerName || 'Unknown'} •{' '}
                            {i.projectName || (
                              <span className="italic text-gray-400">
                                Orphaned
                              </span>
                            )}
                          </p>
                        </div>

                        {/* Time */}
                        <div className="text-[11px] sm:text-xs text-gray-400 whitespace-nowrap shrink-0 pt-0.5">
                          {formatRelativeTime(i.createdAt)}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </SectionCard>
            </div>

            {/* Top users */}
            <div>
              <SectionCard title="Top users" description="By inspection count">
                {data.topUsersByInspections.length === 0 ? (
                  <EmptyState title="No activity yet" />
                ) : (
                  <ul className="space-y-3">
                    {data.topUsersByInspections.map((u, idx) => (
                      <li key={u.uid} className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-xs font-semibold text-gray-600 shrink-0">
                          {idx + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 truncate">
                            {u.name || u.email || 'Unknown'}
                          </p>
                          <p className="text-xs text-gray-500 truncate">
                            {u.email}
                          </p>
                        </div>
                        <div className="text-sm font-semibold text-gray-700 shrink-0">
                          {u.count}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </SectionCard>
            </div>
          </div>

          {/* Breakdowns — single col on phones */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <SectionCard title="By level" description="Inspections grouped by level">
              <BarList items={data.byLevel.map((b) => ({ label: b.level, count: b.count }))} />
            </SectionCard>

            <SectionCard title="By object" description="Inspections grouped by object">
              <BarList items={data.byObject.map((b) => ({ label: b.object, count: b.count }))} />
            </SectionCard>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Helpers ────────────────────────────────────────────────

function BarList({ items }: { items: { label: string; count: number }[] }) {
  if (items.length === 0) {
    return <EmptyState title="No data" />;
  }
  const max = Math.max(...items.map((i) => i.count), 1);

  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item.label}>
          <div className="flex items-center justify-between mb-1">
            <span className="text-sm font-medium text-gray-700">{item.label}</span>
            <span className="text-sm text-gray-500 tabular-nums">{item.count}</span>
          </div>
          <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-500 rounded-full transition-all"
              style={{ width: `${(item.count / max) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

function formatRelativeTime(iso: string | null): string {
  if (!iso) return '';
  const ms = new Date(iso).getTime();
  if (isNaN(ms)) return '';
  const diff = Date.now() - ms;
  const min = Math.floor(diff / 60_000);
  const hr = Math.floor(diff / 3_600_000);
  const day = Math.floor(diff / 86_400_000);
  if (min < 1) return 'just now';
  if (min < 60) return `${min}m ago`;
  if (hr < 24) return `${hr}h ago`;
  if (day < 30) return `${day}d ago`;
  return new Date(iso).toLocaleDateString();
}