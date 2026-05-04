import { db } from '../config/firebase';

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

export interface ListInspectionsFilters {
  ownerId?: string;
  projectId?: string;
  level?: string;
  object?: string;
  startDate?: string; // ISO
  endDate?: string;   // ISO
  limit?: number;
}

/**
 * List inspections — globally or filtered.
 * Uses collectionGroup('inspections') to span all users/projects.
 */
export async function listAllInspections(
  filters: ListInspectionsFilters = {}
): Promise<AdminInspectionSummary[]> {
  // 1. Pull inspection docs (collectionGroup spans every user/project)
  const snap = await db.collectionGroup('inspections').get();

  // 2. Parse + filter in memory.
  //    We avoid Firestore where() chains here because each combination
  //    would require its own composite index. With expected volumes
  //    (hundreds, low thousands), in-memory filtering is fine.
  let items = snap.docs.map((doc) => {
    const data = doc.data();
    const segments = doc.ref.path.split('/');
    // Path: users/{ownerId}/projects/{projectId}/inspections/{inspectionId}
    const ownerId = segments[1] || '';
    const projectId = segments[3] || '';

    return {
      id: doc.id,
      projectId,
      ownerId,
      imageUrl: data.imageUrl || null,
      level: data.level || '',
      object: data.object || '',
      description: data.description || '',
      category: data.category || null,
      createdAt: data.createdAt || null,
      isSynced: data.isSynced === true,
      _data: data,
    };
  });

  // 3. Apply filters
  if (filters.ownerId) {
    items = items.filter((i) => i.ownerId === filters.ownerId);
  }
  if (filters.projectId) {
    items = items.filter((i) => i.projectId === filters.projectId);
  }
  if (filters.level) {
    items = items.filter((i) =>
      i.level.toLowerCase() === filters.level!.toLowerCase()
    );
  }
  if (filters.object) {
    items = items.filter((i) =>
      i.object.toLowerCase() === filters.object!.toLowerCase()
    );
  }
  if (filters.startDate) {
    const start = new Date(filters.startDate).getTime();
    items = items.filter((i) =>
      i.createdAt ? new Date(i.createdAt).getTime() >= start : false
    );
  }
  if (filters.endDate) {
    const end = new Date(filters.endDate).getTime();
    items = items.filter((i) =>
      i.createdAt ? new Date(i.createdAt).getTime() <= end : false
    );
  }

  // 4. Newest first
  items.sort((a, b) => {
    const aT = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const bT = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return bT - aT;
  });

  // 5. Limit (after sort)
  const limit = filters.limit && filters.limit > 0 ? filters.limit : 500;
  items = items.slice(0, limit);

  // 6. Hydrate owner + project names (batched & deduped)
  const ownerIds = new Set(items.map((i) => i.ownerId));
  const projectKeys = new Set(items.map((i) => `${i.ownerId}/${i.projectId}`));

  const ownerMap = new Map<string, { email: string | null; name: string | null }>();
  await Promise.all(
    Array.from(ownerIds).map(async (uid) => {
      const profileSnap = await db.collection('users').doc(uid).get();
      const data = profileSnap.exists ? profileSnap.data() : null;
      ownerMap.set(uid, {
        email: data?.email || null,
        name: data?.name || null,
      });
    })
  );

  const projectMap = new Map<string, string | null>();
  await Promise.all(
    Array.from(projectKeys).map(async (key) => {
      const [ownerId, projectId] = key.split('/');
      const projSnap = await db
        .collection('users')
        .doc(ownerId)
        .collection('projects')
        .doc(projectId)
        .get();
      const data = projSnap.exists ? projSnap.data() : null;
      projectMap.set(key, data?.name || null);
    })
  );

  // 7. Build final summaries
  return items.map((i): AdminInspectionSummary => {
    const owner = ownerMap.get(i.ownerId);
    const projName = projectMap.get(`${i.ownerId}/${i.projectId}`);
    return {
      id: i.id,
      projectId: i.projectId,
      ownerId: i.ownerId,
      ownerEmail: owner?.email || null,
      ownerName: owner?.name || null,
      projectName: projName || null,
      imageUrl: i.imageUrl,
      level: i.level,
      object: i.object,
      description: i.description,
      category: i.category,
      createdAt: i.createdAt,
      isSynced: i.isSynced,
    };
  });
}

/**
 * Delete an inspection (Firestore only — Cloudinary asset stays for now)
 */
export async function deleteInspection(
  ownerId: string,
  projectId: string,
  inspectionId: string
): Promise<void> {
  await db
    .collection('users')
    .doc(ownerId)
    .collection('projects')
    .doc(projectId)
    .collection('inspections')
    .doc(inspectionId)
    .delete();
}