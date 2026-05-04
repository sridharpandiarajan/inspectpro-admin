import apiClient from './client';

export interface AdminProjectSummary {
  id: string;
  ownerId: string;
  ownerEmail: string | null;
  ownerName: string | null;
  name: string;
  clientName: string | null;
  location: string | null;
  createdAt: string | null;
  inspectionCount: number;
}

export async function fetchProjects(): Promise<AdminProjectSummary[]> {
  const res = await apiClient.get('/projects');
  return res.data.projects;
}

export async function fetchProjectsByUser(userId: string): Promise<AdminProjectSummary[]> {
  const res = await apiClient.get(`/projects/by-user/${userId}`);
  return res.data.projects;
}

export async function fetchProject(userId: string, projectId: string): Promise<AdminProjectSummary> {
  const res = await apiClient.get(`/projects/${userId}/${projectId}`);
  return res.data.project;
}

export async function deleteProject(userId: string, projectId: string): Promise<void> {
  await apiClient.delete(`/projects/${userId}/${projectId}`);
}