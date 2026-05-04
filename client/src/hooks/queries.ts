import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  fetchUsers,
  fetchUser,
  setUserDisabled,
  setUserAdmin,
  deleteUser,
} from '../api/users';
import {
  fetchProjects,
  fetchProjectsByUser,
  fetchProject,
  deleteProject,
} from '../api/projects';
import {
  fetchInspections,
  deleteInspection,
  type InspectionFilters,
} from '../api/inspections';
import { fetchAnalytics } from '../api/analytics';
import { fetchReports, deleteReport as deleteReportApi } from '../api/reports';

// ─── QUERY KEYS ─────────────────────────────────────────────
// Centralized so we can invalidate consistently after mutations
export const queryKeys = {
  users: ['users'] as const,
  user: (uid: string) => ['users', uid] as const,
  projects: ['projects'] as const,
  projectsByUser: (uid: string) => ['projects', 'by-user', uid] as const,
  project: (uid: string, pid: string) => ['projects', uid, pid] as const,
  inspections: (filters: InspectionFilters) => ['inspections', filters] as const,
  analytics: ['analytics'] as const,
  reports: ['reports'] as const,
};

// ─── USERS ──────────────────────────────────────────────────
export function useUsers() {
  return useQuery({
    queryKey: queryKeys.users,
    queryFn: fetchUsers,
  });
}

export function useUser(uid: string) {
  return useQuery({
    queryKey: queryKeys.user(uid),
    queryFn: () => fetchUser(uid),
    enabled: !!uid,
  });
}

export function useSetUserDisabled() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ uid, disabled }: { uid: string; disabled: boolean }) =>
      setUserDisabled(uid, disabled),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.users });
    },
  });
}

export function useSetUserAdmin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ uid, isAdmin }: { uid: string; isAdmin: boolean }) =>
      setUserAdmin(uid, isAdmin),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.users });
    },
  });
}

export function useDeleteUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (uid: string) => deleteUser(uid),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.users });
      qc.invalidateQueries({ queryKey: queryKeys.analytics });
    },
  });
}

// ─── PROJECTS ───────────────────────────────────────────────
export function useProjects() {
  return useQuery({
    queryKey: queryKeys.projects,
    queryFn: fetchProjects,
  });
}

export function useProjectsByUser(userId: string) {
  return useQuery({
    queryKey: queryKeys.projectsByUser(userId),
    queryFn: () => fetchProjectsByUser(userId),
    enabled: !!userId,
  });
}

export function useProject(userId: string, projectId: string) {
  return useQuery({
    queryKey: queryKeys.project(userId, projectId),
    queryFn: () => fetchProject(userId, projectId),
    enabled: !!userId && !!projectId,
  });
}

export function useDeleteProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, projectId }: { userId: string; projectId: string }) =>
      deleteProject(userId, projectId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.projects });
      qc.invalidateQueries({ queryKey: queryKeys.analytics });
    },
  });
}

// ─── INSPECTIONS ────────────────────────────────────────────
export function useInspections(filters: InspectionFilters = {}) {
  return useQuery({
    queryKey: queryKeys.inspections(filters),
    queryFn: () => fetchInspections(filters),
  });
}

export function useDeleteInspection() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      userId,
      projectId,
      inspectionId,
    }: {
      userId: string;
      projectId: string;
      inspectionId: string;
    }) => deleteInspection(userId, projectId, inspectionId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['inspections'] });
      qc.invalidateQueries({ queryKey: queryKeys.analytics });
    },
  });
}

// ─── ANALYTICS ──────────────────────────────────────────────
export function useAnalytics() {
  return useQuery({
    queryKey: queryKeys.analytics,
    queryFn: fetchAnalytics,
    refetchOnWindowFocus: true, // analytics should feel fresh on the dashboard
  });
}
// ─── REPORTS ────────────────────────────────────────────────
export function useReports() {
  return useQuery({
    queryKey: queryKeys.reports,
    queryFn: fetchReports,
  });
}

export function useDeleteReport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, reportId }: { userId: string; reportId: string }) =>
      deleteReportApi(userId, reportId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.reports });
    },
  });
}