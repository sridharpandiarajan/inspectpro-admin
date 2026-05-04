import apiClient from './client';

export interface AdminInspectionSummary {
  id: string;
  projectId: string;
  ownerId: string;
  ownerEmail: string | null;
  ownerName: string | null;
  projectName: string | null;
  imageUrl: string | null;
  level: string;
  object: string;
  description: string;
  category: string | null;
  createdAt: string | null;
  isSynced: boolean;
}

export interface InspectionFilters {
  ownerId?: string;
  projectId?: string;
  level?: string;
  object?: string;
  startDate?: string;
  endDate?: string;
  limit?: number;
}

export async function fetchInspections(filters: InspectionFilters = {}): Promise<AdminInspectionSummary[]> {
  const params: Record<string, string> = {};
  if (filters.ownerId) params.ownerId = filters.ownerId;
  if (filters.projectId) params.projectId = filters.projectId;
  if (filters.level) params.level = filters.level;
  if (filters.object) params.object = filters.object;
  if (filters.startDate) params.startDate = filters.startDate;
  if (filters.endDate) params.endDate = filters.endDate;
  if (filters.limit) params.limit = String(filters.limit);

  const res = await apiClient.get('/inspections', { params });
  return res.data.inspections;
}

export async function deleteInspection(
  userId: string,
  projectId: string,
  inspectionId: string
): Promise<void> {
  await apiClient.delete(`/inspections/${userId}/${projectId}/${inspectionId}`);
}