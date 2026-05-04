import apiClient from './client';

export interface AnalyticsSummary {
  users: {
    total: number;
    admins: number;
    disabled: number;
    activeLast7Days: number;
  };
  projects: { total: number };
  inspections: {
    total: number;
    last7Days: number;
    last30Days: number;
    syncedRatio: number;
  };
  topUsersByInspections: Array<{
    uid: string;
    name: string | null;
    email: string | null;
    count: number;
  }>;
  byLevel: Array<{ level: string; count: number }>;
  byObject: Array<{ object: string; count: number }>;
  recentInspections: Array<{
    id: string;
    ownerId: string;
    ownerName: string | null;
    projectId: string;
    projectName: string | null;
    level: string;
    object: string;
    imageUrl: string | null;
    createdAt: string | null;
  }>;
}

export async function fetchAnalytics(): Promise<AnalyticsSummary> {
  const res = await apiClient.get('/analytics');
  return res.data.data;
}