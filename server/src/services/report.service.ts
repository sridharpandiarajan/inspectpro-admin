import { db } from '../config/firebase';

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

/**
 * List ALL reports across ALL users via collectionGroup query
 */
export async function listAllReports(): Promise<AdminReportSummary[]> {
  const snap = await db.collectionGroup('reports').get();

  // Collect unique owner IDs for batched profile lookup
  const ownerIds = new Set<string>();
  snap.docs.forEach((doc) => {
    const segments = doc.ref.path.split('/');
    if (segments[0] === 'users' && segments[1]) {
      ownerIds.add(segments[1]);
    }
  });

  const profiles = new Map<string, { email: string | null; name: string | null }>();
  await Promise.all(
    Array.from(ownerIds).map(async (uid) => {
      const profileSnap = await db.collection('users').doc(uid).get();
      const data = profileSnap.exists ? profileSnap.data() : null;
      profiles.set(uid, {
        email: data?.email || null,
        name: data?.name || null,
      });
    })
  );

  const reports: AdminReportSummary[] = snap.docs.map((doc) => {
    const data = doc.data();
    const segments = doc.ref.path.split('/');
    const ownerId = segments[1] || '';
    const owner = profiles.get(ownerId);

    return {
      id: doc.id,
      ownerId,
      ownerEmail: owner?.email || null,
      ownerName: owner?.name || null,
      pdfUrl: data.pdfUrl || '',
      startDate: data.startDate || null,
      endDate: data.endDate || null,
      createdAt: data.createdAt || null,
      inspectionCount: typeof data.inspectionCount === 'number' ? data.inspectionCount : 0,
      columns: typeof data.columns === 'number' ? data.columns : null,
      projectId: data.projectId || null,
    };
  });

  // Newest first
  reports.sort((a, b) => {
    const aT = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const bT = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return bT - aT;
  });

  return reports;
}

/**
 * Delete a report's Firestore metadata.
 * Cloudinary asset stays (would need API key + secret to remove).
 */
export async function deleteReport(userId: string, reportId: string): Promise<void> {
  await db.collection('users').doc(userId).collection('reports').doc(reportId).delete();
}