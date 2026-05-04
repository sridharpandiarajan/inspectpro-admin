import { useState, useMemo } from 'react';
import {
  Users,
  Search,
  Shield,
  ShieldOff,
  UserX,
  UserCheck,
  Trash2,
  AlertCircle,
} from 'lucide-react';
import {
  useUsers,
  useSetUserDisabled,
  useSetUserAdmin,
  useDeleteUser,
} from '../hooks/queries';
import { useAuth } from '../context/AuthContext';
import EmptyState from '../components/EmptyState';
import ConfirmDialog from '../components/ConfirmDialog';
import type { AdminUserSummary } from '../api/users';

type ConfirmAction =
  | { kind: 'disable'; user: AdminUserSummary }
  | { kind: 'enable'; user: AdminUserSummary }
  | { kind: 'promote'; user: AdminUserSummary }
  | { kind: 'demote'; user: AdminUserSummary }
  | { kind: 'delete'; user: AdminUserSummary }
  | null;

export default function UsersPage() {
  const { user: currentUser } = useAuth();
  const { data: users, isLoading, error, refetch, isFetching } = useUsers();
  const setDisabled = useSetUserDisabled();
  const setAdmin = useSetUserAdmin();
  const removeUser = useDeleteUser();

  const [search, setSearch] = useState('');
  const [confirm, setConfirm] = useState<ConfirmAction>(null);

  const filteredUsers = useMemo(() => {
    if (!users) return [];
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter((u) => {
      return (
        u.email?.toLowerCase().includes(q) ||
        u.name?.toLowerCase().includes(q) ||
        u.displayName?.toLowerCase().includes(q) ||
        u.uid.toLowerCase().includes(q)
      );
    });
  }, [users, search]);

  const handleConfirm = async () => {
    if (!confirm) return;
    try {
      switch (confirm.kind) {
        case 'disable':
          await setDisabled.mutateAsync({ uid: confirm.user.uid, disabled: true });
          break;
        case 'enable':
          await setDisabled.mutateAsync({ uid: confirm.user.uid, disabled: false });
          break;
        case 'promote':
          await setAdmin.mutateAsync({ uid: confirm.user.uid, isAdmin: true });
          break;
        case 'demote':
          await setAdmin.mutateAsync({ uid: confirm.user.uid, isAdmin: false });
          break;
        case 'delete':
          await removeUser.mutateAsync(confirm.user.uid);
          break;
      }
      setConfirm(null);
    } catch (err) {
      // mutation already logged the error; keep dialog open so user sees something
      console.error('Action failed', err);
    }
  };

  const isMutating =
    setDisabled.isPending || setAdmin.isPending || removeUser.isPending;

  return (
    <div>
      {/* Header */}
      <div className="mb-6 flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 mb-1">Users</h1>
          <p className="text-sm text-gray-600">
            {users ? `${users.length} total` : 'Loading...'}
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
          placeholder="Search by name, email, or UID..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center">
          <p className="text-sm text-gray-500">Loading users...</p>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-5 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-red-900">Failed to load users</p>
            <p className="text-xs text-red-700 mt-1">{(error as Error).message}</p>
          </div>
        </div>
      )}

      {/* Table */}
      {users && (
        <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
          {filteredUsers.length === 0 ? (
            <EmptyState
              icon={<Users className="w-5 h-5" />}
              title={search ? 'No users match your search' : 'No users yet'}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <Th>User</Th>
                    <Th>Status</Th>
                    <Th>Projects</Th>
                    <Th>Joined</Th>
                    <Th align="right">Actions</Th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredUsers.map((u) => {
                    const isMe = u.uid === currentUser?.uid;
                    return (
                      <tr key={u.uid} className="hover:bg-gray-50/50">
                        {/* User */}
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-100 to-purple-100 flex items-center justify-center text-sm font-semibold text-blue-700 shrink-0">
                              {(u.name || u.displayName || u.email || '?')[0].toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <p className="text-sm font-medium text-gray-900 truncate">
                                  {u.name || u.displayName || 'No name'}
                                </p>
                                {isMe && (
                                  <span className="text-xs text-gray-500 italic">(you)</span>
                                )}
                              </div>
                              <p className="text-xs text-gray-500 truncate">{u.email}</p>
                            </div>
                          </div>
                        </td>

                        {/* Status badges */}
                        <td className="px-5 py-4">
                          <div className="flex flex-wrap gap-1.5">
                            {u.isAdmin && (
                              <Badge color="blue" icon={<Shield className="w-3 h-3" />}>
                                Admin
                              </Badge>
                            )}
                            {u.disabled && <Badge color="red">Disabled</Badge>}
                            {!u.isAdmin && !u.disabled && (
                              <Badge color="gray">Active</Badge>
                            )}
                          </div>
                        </td>

                        {/* Projects */}
                        <td className="px-5 py-4 text-sm text-gray-700 tabular-nums">
                          {u.projectCount}
                        </td>

                        {/* Joined */}
                        <td className="px-5 py-4 text-xs text-gray-500">
                          {formatDate(u.createdAt)}
                        </td>

                        {/* Actions */}
                        <td className="px-5 py-4">
                          <div className="flex items-center justify-end gap-1">
                            {/* Disable / Enable */}
                            <ActionButton
                              icon={u.disabled ? <UserCheck className="w-4 h-4" /> : <UserX className="w-4 h-4" />}
                              label={u.disabled ? 'Enable' : 'Disable'}
                              disabled={isMe}
                              onClick={() =>
                                setConfirm({
                                  kind: u.disabled ? 'enable' : 'disable',
                                  user: u,
                                })
                              }
                            />
                            {/* Promote / Demote */}
                            <ActionButton
                              icon={u.isAdmin ? <ShieldOff className="w-4 h-4" /> : <Shield className="w-4 h-4" />}
                              label={u.isAdmin ? 'Demote' : 'Promote'}
                              disabled={isMe}
                              onClick={() =>
                                setConfirm({
                                  kind: u.isAdmin ? 'demote' : 'promote',
                                  user: u,
                                })
                              }
                            />
                            {/* Delete */}
                            <ActionButton
                              icon={<Trash2 className="w-4 h-4" />}
                              label="Delete"
                              danger
                              disabled={isMe}
                              onClick={() => setConfirm({ kind: 'delete', user: u })}
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Confirm dialog */}
      <ConfirmDialog
        open={!!confirm}
        title={confirm ? confirmTitle(confirm) : ''}
        message={confirm ? confirmMessage(confirm) : ''}
        confirmLabel={confirm ? confirmAction(confirm) : ''}
        destructive={confirm?.kind === 'delete' || confirm?.kind === 'disable'}
        loading={isMutating}
        onConfirm={handleConfirm}
        onCancel={() => setConfirm(null)}
      />
    </div>
  );
}

// ─── Helpers ────────────────────────────────────────────────

function Th({
  children,
  align = 'left',
}: {
  children: React.ReactNode;
  align?: 'left' | 'right';
}) {
  return (
    <th
      className={`px-5 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide ${
        align === 'right' ? 'text-right' : 'text-left'
      }`}
    >
      {children}
    </th>
  );
}

function Badge({
  children,
  color,
  icon,
}: {
  children: React.ReactNode;
  color: 'blue' | 'red' | 'gray';
  icon?: React.ReactNode;
}) {
  const styles = {
    blue: 'bg-blue-50 text-blue-700 border-blue-200',
    red: 'bg-red-50 text-red-700 border-red-200',
    gray: 'bg-gray-50 text-gray-700 border-gray-200',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium border ${styles[color]}`}
    >
      {icon}
      {children}
    </span>
  );
}

function ActionButton({
  icon,
  label,
  disabled,
  danger,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  disabled?: boolean;
  danger?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={disabled ? 'Cannot modify your own account' : label}
      className={`p-2 rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed ${
        danger
          ? 'text-red-600 hover:bg-red-50'
          : 'text-gray-600 hover:bg-gray-100'
      }`}
    >
      {icon}
    </button>
  );
}

function formatDate(iso: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function confirmTitle(c: ConfirmAction): string {
  if (!c) return '';
  const target = c.user.email || c.user.name || c.user.uid;
  switch (c.kind) {
    case 'disable':
      return `Disable ${target}?`;
    case 'enable':
      return `Enable ${target}?`;
    case 'promote':
      return `Promote ${target} to admin?`;
    case 'demote':
      return `Remove admin access for ${target}?`;
    case 'delete':
      return `Delete ${target}?`;
  }
}

function confirmMessage(c: ConfirmAction): string {
  if (!c) return '';
  switch (c.kind) {
    case 'disable':
      return 'They will not be able to sign in until you re-enable the account.';
    case 'enable':
      return 'They will be able to sign in to InspectPro again.';
    case 'promote':
      return 'They will gain full admin access to this panel and all data.';
    case 'demote':
      return 'They will no longer be able to access the admin panel.';
    case 'delete':
      return 'Their account and profile will be permanently removed. Their projects and inspections will remain in the database.';
  }
}

function confirmAction(c: ConfirmAction): string {
  if (!c) return 'Confirm';
  switch (c.kind) {
    case 'disable':
      return 'Disable account';
    case 'enable':
      return 'Enable account';
    case 'promote':
      return 'Promote to admin';
    case 'demote':
      return 'Remove admin';
    case 'delete':
      return 'Delete permanently';
  }
}