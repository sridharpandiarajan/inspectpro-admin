import apiClient from './client';

export interface AdminReportSummary {
  id: string;
  ownerId: string;
  ownerEmail: string | null;
  ownerName: string | null;
  pdfUrl: string;
  startDate: string | null;
  endDate: string | null;
  createdAt: string | null;
  inspectionCount: number;
  columns: number | null;
  projectId: string | null;
}

export async function fetchReports(): Promise<AdminReportSummary[]> {
  const res = await apiClient.get('/reports');
  return res.data.reports;
}

export async function deleteReport(userId: string, reportId: string): Promise<void> {
  await apiClient.delete(`/reports/${userId}/${reportId}`);
}