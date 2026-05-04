import { useState, useMemo } from 'react';
import {
  FileText,
  Search,
  AlertCircle,
  ExternalLink,
  Download,
  Trash2,
  Calendar,
  Camera,
  User,
} from 'lucide-react';
import { useReports, useDeleteReport } from '../hooks/queries';
import EmptyState from '../components/EmptyState';
import ConfirmDialog from '../components/ConfirmDialog';
import type { AdminReportSummary } from '../api/reports';

export default function ReportsPage() {
  const { data: reports, isLoading, error, refetch, isFetching } = useReports();
  const deleteReport = useDeleteReport();

  const [search, setSearch] = useState('');
  const [pendingDelete, setPendingDelete] = useState<AdminReportSummary | null>(null);

  const filtered = useMemo(() => {
    if (!reports) return [];
    const q = search.trim().toLowerCase();
    if (!q) return reports;
    return reports.filter(
      (r) =>
        r.ownerName?.toLowerCase().includes(q) ||
        r.ownerEmail?.toLowerCase().includes(q) ||
        r.id.toLowerCase().includes(q)
    );
  }, [reports, search]);

  const handleDelete = async () => {
    if (!pendingDelete) return;
    try {
      await deleteReport.mutateAsync({
        userId: pendingDelete.ownerId,
        reportId: pendingDelete.id,
      });
      setPendingDelete(null);
    } catch (err) {
      console.error('Delete failed', err);
    }
  };

  return (
    <div>
      {/* Header */}
      <div className="mb-6 flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 mb-1">Reports</h1>
          <p className="text-sm text-gray-600">
            {reports ? `${reports.length} total` : 'Loading...'}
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
          placeholder="Search by owner name, email, or report ID..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center">
          <p className="text-sm text-gray-500">Loading reports...</p>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-5 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-red-900">Failed to load reports</p>
            <p className="text-xs text-red-700 mt-1">{(error as Error).message}</p>
          </div>
        </div>
      )}

      {/* Empty */}
      {reports && filtered.length === 0 && (
        <div className="bg-white rounded-2xl border border-gray-200">
          <EmptyState
            icon={<FileText className="w-5 h-5" />}
            title={search ? 'No reports match your search' : 'No reports yet'}
            description={
              search
                ? 'Try a different keyword'
                : 'Reports generated in the mobile app will appear here'
            }
          />
        </div>
      )}

      {/* List */}
      {reports && filtered.length > 0 && (
        <div className="space-y-3">
          {filtered.map((r) => (
            <div
              key={r.id}
              className="bg-white rounded-2xl border border-gray-200 p-5 hover:border-blue-200 transition-colors"
            >
              <div className="flex items-start gap-4">
                {/* Icon */}
                <div className="w-11 h-11 rounded-xl bg-red-50 text-red-600 flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5" />
                </div>

                {/* Body */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-gray-900 truncate">
                        {r.startDate && r.endDate
                          ? `${formatDate(r.startDate)} → ${formatDate(r.endDate)}`
                          : 'Report'}
                      </h3>
                      <p className="text-xs text-gray-500 mt-0.5">
                        Generated {r.createdAt ? formatRelativeTime(r.createdAt) : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <a
                        href={r.pdfUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg"
                        title="Open PDF"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                      <a
                        href={r.pdfUrl}
                        download
                        target="_blank"
                        rel="noreferrer"
                        className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg"
                        title="Download PDF"
                      >
                        <Download className="w-4 h-4" />
                      </a>
                      <button
                        onClick={() => setPendingDelete(r)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                        title="Delete report"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Meta row */}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-600">
                    <Meta icon={<User className="w-3.5 h-3.5" />}>
                      {r.ownerName || r.ownerEmail || 'Unknown'}
                    </Meta>
                    <Meta icon={<Camera className="w-3.5 h-3.5" />}>
                      {r.inspectionCount} inspection{r.inspectionCount === 1 ? '' : 's'}
                    </Meta>
                    {r.columns && (
                      <Meta icon={<Calendar className="w-3.5 h-3.5" />}>
                        {r.columns}×{r.columns} layout
                      </Meta>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Confirm dialog */}
      <ConfirmDialog
        open={!!pendingDelete}
        title="Delete this report?"
        message="The report metadata will be removed from Firestore. The PDF file in Cloudinary stays."
        confirmLabel="Delete report"
        destructive
        loading={deleteReport.isPending}
        onConfirm={handleDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}

// ─── Helpers ────────────────────────────────────────────────

function Meta({
  icon,
  children,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="text-gray-400">{icon}</span>
      {children}
    </span>
  );
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatRelativeTime(iso: string): string {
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