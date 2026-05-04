import { useState, useMemo, useEffect } from 'react';
import {
  Camera,
  Search,
  AlertCircle,
  Filter,
  X,
  Image as ImageIcon,
} from 'lucide-react';
import {
  useInspections,
  useUsers,
  useProjects,
  useDeleteInspection,
} from '../hooks/queries';
import EmptyState from '../components/EmptyState';
import Lightbox from '../components/Lightbox';
import ConfirmDialog from '../components/ConfirmDialog';
import type { AdminInspectionSummary } from '../api/inspections';

export default function InspectionsPage() {
  // Filter state (local — sent to API as query params)
  const [ownerId, setOwnerId] = useState<string>('');
  const [projectId, setProjectId] = useState<string>('');
  const [level, setLevel] = useState<string>('');
  const [object, setObject] = useState<string>('');
  const [search, setSearch] = useState<string>('');

  // Lightbox state
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [pendingDelete, setPendingDelete] = useState<AdminInspectionSummary | null>(null);

  // Queries
  const filters = useMemo(
    () => ({
      ownerId: ownerId || undefined,
      projectId: projectId || undefined,
      level: level || undefined,
      object: object || undefined,
    }),
    [ownerId, projectId, level, object]
  );

  const { data, isLoading, error, refetch, isFetching } = useInspections(filters);
  const users = useUsers();
  const projects = useProjects();
  const deleteInspection = useDeleteInspection();

  // Local search filter (client-side, applies after API filter)
  const filtered = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    if (!q) return data;
    return data.filter(
      (i) =>
        i.level.toLowerCase().includes(q) ||
        i.object.toLowerCase().includes(q) ||
        i.description.toLowerCase().includes(q) ||
        i.ownerName?.toLowerCase().includes(q) ||
        i.ownerEmail?.toLowerCase().includes(q) ||
        i.projectName?.toLowerCase().includes(q)
    );
  }, [data, search]);

  // Reset lightbox if filtered list shrinks below current index
  useEffect(() => {
    if (activeIndex !== null && activeIndex >= filtered.length) {
      setActiveIndex(filtered.length > 0 ? 0 : null);
    }
  }, [filtered.length, activeIndex]);

  // Unique levels/objects from current data, for dropdown options
  const levelOptions = useMemo(() => {
    if (!data) return [];
    return Array.from(new Set(data.map((i) => i.level).filter(Boolean))).sort();
  }, [data]);

  const objectOptions = useMemo(() => {
    if (!data) return [];
    return Array.from(new Set(data.map((i) => i.object).filter(Boolean))).sort();
  }, [data]);

  // Project options filtered by selected owner
  const projectOptions = useMemo(() => {
    if (!projects.data) return [];
    if (!ownerId) return projects.data;
    return projects.data.filter((p) => p.ownerId === ownerId);
  }, [projects.data, ownerId]);

  const hasFilters = !!(ownerId || projectId || level || object || search);
  const clearFilters = () => {
    setOwnerId('');
    setProjectId('');
    setLevel('');
    setObject('');
    setSearch('');
  };

  const handleDelete = async () => {
    if (!pendingDelete) return;
    try {
      await deleteInspection.mutateAsync({
        userId: pendingDelete.ownerId,
        projectId: pendingDelete.projectId,
        inspectionId: pendingDelete.id,
      });
      setPendingDelete(null);
      // Close lightbox if open on the deleted item
      setActiveIndex(null);
    } catch (err) {
      console.error('Delete failed', err);
    }
  };

  return (
    <div>
      {/* Header */}
      <div className="mb-6 flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 mb-1">Inspections</h1>
          <p className="text-sm text-gray-600">
            {data ? `${filtered.length} of ${data.length} shown` : 'Loading...'}
          </p>
        </div>
        <button
          onClick={() => refetch()}
          disabled={isFetching}
          className="text-sm text-gray-600 hover:text-gray-900 font-medium disabled:opacity-50"
        >
          {isFetching ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {/* Filter bar */}
      <div className="bg-white rounded-2xl border border-gray-200 p-4 mb-6">
        <div className="flex items-center gap-2 mb-3">
          <Filter className="w-4 h-4 text-gray-500" />
          <span className="text-xs font-medium text-gray-700 uppercase tracking-wide">
            Filters
          </span>
          {hasFilters && (
            <button
              onClick={clearFilters}
              className="ml-auto inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700"
            >
              <X className="w-3 h-3" />
              Clear
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
          {/* Search */}
          <div className="relative lg:col-span-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Owner */}
          <FilterSelect
            value={ownerId}
            onChange={(v) => {
              setOwnerId(v);
              setProjectId(''); // reset project when owner changes
            }}
            placeholder="All owners"
          >
            {users.data?.map((u) => (
              <option key={u.uid} value={u.uid}>
                {u.name || u.displayName || u.email || u.uid}
              </option>
            ))}
          </FilterSelect>

          {/* Project */}
          <FilterSelect
            value={projectId}
            onChange={setProjectId}
            placeholder="All projects"
          >
            {projectOptions.map((p) => (
              <option key={`${p.ownerId}-${p.id}`} value={p.id}>
                {p.name}
              </option>
            ))}
          </FilterSelect>

          {/* Level */}
          <FilterSelect value={level} onChange={setLevel} placeholder="All levels">
            {levelOptions.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </FilterSelect>
        </div>

        {/* Object filter row */}
        <div className="mt-3 grid grid-cols-1 md:grid-cols-5 gap-3">
          <div className="md:col-span-1">
            <FilterSelect value={object} onChange={setObject} placeholder="All objects">
              {objectOptions.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </FilterSelect>
          </div>
        </div>
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center">
          <p className="text-sm text-gray-500">Loading inspections...</p>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-5 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-red-900">
              Failed to load inspections
            </p>
            <p className="text-xs text-red-700 mt-1">{(error as Error).message}</p>
          </div>
        </div>
      )}

      {/* Empty */}
      {data && filtered.length === 0 && (
        <div className="bg-white rounded-2xl border border-gray-200">
          <EmptyState
            icon={<Camera className="w-5 h-5" />}
            title={hasFilters ? 'No inspections match your filters' : 'No inspections yet'}
            description={
              hasFilters
                ? 'Try clearing some filters'
                : 'Inspections captured in the mobile app will appear here'
            }
          />
        </div>
      )}

      {/* Grid */}
      {data && filtered.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {filtered.map((i, idx) => (
            <button
              key={i.id}
              onClick={() => setActiveIndex(idx)}
              className="bg-white rounded-xl border border-gray-200 overflow-hidden text-left hover:shadow-md hover:border-blue-300 transition-all"
            >
              <div className="aspect-square bg-gray-100 relative">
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
                    <ImageIcon className="w-6 h-6 text-gray-400" />
                  </div>
                )}
                {!i.isSynced && (
                  <span className="absolute top-1.5 right-1.5 text-[10px] font-medium bg-amber-50 text-amber-700 px-1.5 py-0.5 rounded border border-amber-200">
                    Pending
                  </span>
                )}
              </div>
              <div className="p-2.5">
                <p className="text-xs font-medium text-gray-900 truncate">
                  {i.level} • {i.object}
                </p>
                <p className="text-[10px] text-gray-500 truncate mt-0.5">
                  {i.ownerName || i.ownerEmail || 'Unknown'}
                </p>
                <p className="text-[10px] text-gray-400 truncate">
                  {i.projectName || <span className="italic">Orphaned</span>}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Lightbox */}
      <Lightbox
        inspection={activeIndex !== null ? filtered[activeIndex] : null}
        onClose={() => setActiveIndex(null)}
        onPrev={
          activeIndex !== null && activeIndex > 0
            ? () => setActiveIndex(activeIndex - 1)
            : undefined
        }
        onNext={
          activeIndex !== null && activeIndex < filtered.length - 1
            ? () => setActiveIndex(activeIndex + 1)
            : undefined
        }
        hasPrev={activeIndex !== null && activeIndex > 0}
        hasNext={activeIndex !== null && activeIndex < filtered.length - 1}
        onDelete={(i) => setPendingDelete(i)}
      />

      {/* Delete confirm */}
      <ConfirmDialog
        open={!!pendingDelete}
        title="Delete this inspection?"
        message={
          pendingDelete
            ? `${pendingDelete.level} • ${pendingDelete.object} — by ${pendingDelete.ownerName || pendingDelete.ownerEmail || 'Unknown'}. This will remove the inspection record from Firestore. The Cloudinary image stays.`
            : ''
        }
        confirmLabel="Delete inspection"
        destructive
        loading={deleteInspection.isPending}
        onConfirm={handleDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}

// ─── Helpers ────────────────────────────────────────────────

function FilterSelect({
  value,
  onChange,
  placeholder,
  children,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  children: React.ReactNode;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
    >
      <option value="">{placeholder}</option>
      {children}
    </select>
  );
}