import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  FolderKanban,
  Search,
  AlertCircle,
  ChevronRight,
  Camera,
  User,
  MapPin,
  Building2,
} from 'lucide-react';
import { useProjects } from '../hooks/queries';
import EmptyState from '../components/EmptyState';

export default function ProjectsPage() {
  const { data: projects, isLoading, error, refetch, isFetching } = useProjects();
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    if (!projects) return [];
    const q = search.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.clientName?.toLowerCase().includes(q) ||
        p.location?.toLowerCase().includes(q) ||
        p.ownerName?.toLowerCase().includes(q) ||
        p.ownerEmail?.toLowerCase().includes(q)
    );
  }, [projects, search]);

  return (
    <div>
      {/* Header */}
      <div className="mb-6 flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 mb-1">Projects</h1>
          <p className="text-sm text-gray-600">
            {projects ? `${projects.length} total across all users` : 'Loading...'}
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

      {/* Search */}
      <div className="mb-6 relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          type="text"
          placeholder="Search by name, client, location, or owner..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center">
          <p className="text-sm text-gray-500">Loading projects...</p>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-5 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-red-900">Failed to load projects</p>
            <p className="text-xs text-red-700 mt-1">{(error as Error).message}</p>
          </div>
        </div>
      )}

      {/* Empty */}
      {projects && filtered.length === 0 && (
        <div className="bg-white rounded-2xl border border-gray-200">
          <EmptyState
            icon={<FolderKanban className="w-5 h-5" />}
            title={search ? 'No projects match your search' : 'No projects yet'}
            description={
              search
                ? 'Try a different keyword'
                : 'Projects created in the mobile app will appear here'
            }
          />
        </div>
      )}

      {/* Card grid */}
      {projects && filtered.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((p) => (
            <Link
              key={`${p.ownerId}-${p.id}`}
              to={`/projects/${p.ownerId}/${p.id}`}
              className="group bg-white rounded-2xl border border-gray-200 p-5 hover:border-blue-300 hover:shadow-sm transition-all"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="w-10 h-10 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
                  <FolderKanban className="w-5 h-5" />
                </div>
                <ChevronRight className="w-5 h-5 text-gray-300 group-hover:text-blue-600 transition-colors" />
              </div>

              <h3 className="text-base font-semibold text-gray-900 mb-1 truncate">
                {p.name || 'Untitled project'}
              </h3>

              {p.clientName && (
                <div className="flex items-center gap-1.5 text-xs text-gray-600 mb-1">
                  <Building2 className="w-3.5 h-3.5 text-gray-400" />
                  <span className="truncate">{p.clientName}</span>
                </div>
              )}

              {p.location && (
                <div className="flex items-center gap-1.5 text-xs text-gray-600 mb-3">
                  <MapPin className="w-3.5 h-3.5 text-gray-400" />
                  <span className="truncate">{p.location}</span>
                </div>
              )}

              <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5 text-gray-600 min-w-0">
                  <User className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                  <span className="truncate">
                    {p.ownerName || p.ownerEmail || 'Unknown'}
                  </span>
                </div>
                <div className="flex items-center gap-1 text-gray-700 shrink-0 ml-2">
                  <Camera className="w-3.5 h-3.5" />
                  <span className="font-medium tabular-nums">{p.inspectionCount}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}