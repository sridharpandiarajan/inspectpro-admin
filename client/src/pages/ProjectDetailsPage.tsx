import { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  FolderKanban,
  Building2,
  MapPin,
  User,
  Calendar,
  Trash2,
  Camera,
  AlertCircle,
  Image as ImageIcon,
} from 'lucide-react';
import {
  useProject,
  useInspections,
  useDeleteProject,
} from '../hooks/queries';
import EmptyState from '../components/EmptyState';
import ConfirmDialog from '../components/ConfirmDialog';

export default function ProjectDetailsPage() {
  const { userId, projectId } = useParams<{ userId: string; projectId: string }>();
  const navigate = useNavigate();
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const project = useProject(userId || '', projectId || '');
  const inspections = useInspections({
    ownerId: userId,
    projectId,
  });
  const deleteProject = useDeleteProject();

  const handleDelete = async () => {
    if (!userId || !projectId) return;
    try {
      await deleteProject.mutateAsync({ userId, projectId });
      navigate('/projects', { replace: true });
    } catch (err) {
      console.error('Delete failed', err);
    }
  };

  if (project.isLoading) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center">
        <p className="text-sm text-gray-500">Loading project...</p>
      </div>
    );
  }

  if (project.error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-2xl p-5 flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-medium text-red-900">Failed to load project</p>
          <p className="text-xs text-red-700 mt-1">
            {(project.error as Error).message}
          </p>
        </div>
      </div>
    );
  }

  if (!project.data) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200">
        <EmptyState
          icon={<FolderKanban className="w-5 h-5" />}
          title="Project not found"
          description="It may have been deleted or never existed"
        />
        <div className="text-center pb-6">
          <Link
            to="/projects"
            className="text-sm font-medium text-blue-600 hover:text-blue-700"
          >
            ← Back to projects
          </Link>
        </div>
      </div>
    );
  }

  const p = project.data;

  return (
    <div>
      {/* Back */}
      <Link
        to="/projects"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-gray-900 mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to projects
      </Link>

      {/* Header */}
      <div className="mb-6 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-gray-900 mb-1 truncate">
            {p.name}
          </h1>
          <p className="text-sm text-gray-600">Project details</p>
        </div>
        <button
          onClick={() => setConfirmingDelete(true)}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 border border-red-200"
        >
          <Trash2 className="w-4 h-4" />
          Delete project
        </button>
      </div>

      {/* Info card */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5 mb-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
          <InfoRow icon={<Building2 className="w-4 h-4" />} label="Client">
            {p.clientName || <span className="text-gray-400">Not set</span>}
          </InfoRow>
          <InfoRow icon={<MapPin className="w-4 h-4" />} label="Location">
            {p.location || <span className="text-gray-400">Not set</span>}
          </InfoRow>
          <InfoRow icon={<User className="w-4 h-4" />} label="Owner">
            <div className="text-sm">
              <p className="text-gray-900">{p.ownerName || 'Unknown'}</p>
              <p className="text-xs text-gray-500">{p.ownerEmail}</p>
            </div>
          </InfoRow>
          <InfoRow icon={<Calendar className="w-4 h-4" />} label="Created">
            {p.createdAt ? formatFullDate(p.createdAt) : <span className="text-gray-400">Unknown</span>}
          </InfoRow>
          <InfoRow icon={<Camera className="w-4 h-4" />} label="Inspections">
            <span className="font-semibold text-gray-900">{p.inspectionCount}</span>
          </InfoRow>
        </div>
      </div>

      {/* Inspections */}
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-base font-semibold text-gray-900">Inspections</h2>
        <span className="text-xs text-gray-500">{inspections.data?.length ?? 0} shown</span>
      </div>

      {inspections.isLoading && (
        <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center">
          <p className="text-sm text-gray-500">Loading inspections...</p>
        </div>
      )}

      {inspections.data && inspections.data.length === 0 && (
        <div className="bg-white rounded-2xl border border-gray-200">
          <EmptyState
            icon={<Camera className="w-5 h-5" />}
            title="No inspections yet"
            description="Inspections captured for this project will appear here"
          />
        </div>
      )}

      {inspections.data && inspections.data.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {inspections.data.map((i) => (
            <div
              key={i.id}
              className="bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-sm transition-shadow"
            >
              {/* Image */}
              <div className="aspect-square bg-gray-100">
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
              </div>
              {/* Caption */}
              <div className="p-2.5">
                <p className="text-xs font-medium text-gray-900 truncate">
                  {i.level} • {i.object}
                </p>
                <p className="text-[10px] text-gray-500 mt-0.5">
                  {i.createdAt ? formatShortDate(i.createdAt) : ''}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Confirm dialog */}
      <ConfirmDialog
        open={confirmingDelete}
        title={`Delete "${p.name}"?`}
        message={`This will permanently delete the project AND all ${p.inspectionCount} inspection${p.inspectionCount === 1 ? '' : 's'} under it. This cannot be undone.`}
        confirmLabel="Delete permanently"
        destructive
        loading={deleteProject.isPending}
        onConfirm={handleDelete}
        onCancel={() => setConfirmingDelete(false)}
      />
    </div>
  );
}

// ─── Helpers ────────────────────────────────────────────────

function InfoRow({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="w-8 h-8 rounded-lg bg-gray-50 text-gray-500 flex items-center justify-center shrink-0">
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-xs text-gray-500 mb-0.5">{label}</p>
        <div className="text-sm text-gray-900 truncate">{children}</div>
      </div>
    </div>
  );
}

function formatFullDate(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}