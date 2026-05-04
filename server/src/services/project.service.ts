import { db } from '../config/firebase';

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

/**
 * List ALL projects across ALL users
 * Uses a Firestore collectionGroup query to span every user's subcollection
 */
export async function listAllProjects(): Promise<AdminProjectSummary[]> {
  // 1. CollectionGroup query — scans every collection named "projects"
  //    regardless of where it sits in the path
  const projectsSnap = await db.collectionGroup('projects').get();

  // 2. Build a unique list of owner UIDs so we can batch-fetch profiles
  const ownerUids = new Set<string>();
  projectsSnap.docs.forEach((doc) => {
    // Path looks like: users/{uid}/projects/{projectId}
    const segments = doc.ref.path.split('/');
    if (segments[0] === 'users' && segments[1]) {
      ownerUids.add(segments[1]);
    }
  });

  // 3. Fetch all owner profiles in parallel
  const profiles = new Map<string, { name: string | null; email: string | null }>();
  await Promise.all(
    Array.from(ownerUids).map(async (uid) => {
      const profileSnap = await db.collection('users').doc(uid).get();
      const data = profileSnap.exists ? profileSnap.data() : null;
      profiles.set(uid, {
        name: data?.name || null,
        email: data?.email || null,
      });
    })
  );

  // 4. Map projects to admin summaries with inspection counts
  const summaries: AdminProjectSummary[] = await Promise.all(
    projectsSnap.docs.map(async (doc) => {
      const data = doc.data();
      const segments = doc.ref.path.split('/');
      const ownerId = segments[1] || '';

      // Count inspections under this project
      const inspectionsSnap = await doc.ref.collection('inspections').count().get();

      const owner = profiles.get(ownerId);

      return {
        id: doc.id,
        ownerId,
        ownerEmail: owner?.email || null,
        ownerName: owner?.name || null,
        name: data.name || 'Untitled Project',
        clientName: data.clientName || null,
        location: data.location || null,
        createdAt: data.createdAt || null,
        inspectionCount: inspectionsSnap.data().count,
      };
    })
  );

  // Newest first (handle null createdAt safely)
  summaries.sort((a, b) => {
    const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return bTime - aTime;
  });

  return summaries;
}

/**
 * Get all projects for a single user
 */
export async function listProjectsByUser(userId: string): Promise<AdminProjectSummary[]> {
  const projectsSnap = await db
    .collection('users')
    .doc(userId)
    .collection('projects')
    .get();

  const profileSnap = await db.collection('users').doc(userId).get();
  const profile = profileSnap.exists ? profileSnap.data() : null;

  const summaries: AdminProjectSummary[] = await Promise.all(
    projectsSnap.docs.map(async (doc) => {
      const data = doc.data();
      const inspectionsSnap = await doc.ref.collection('inspections').count().get();

      return {
        id: doc.id,
        ownerId: userId,
        ownerEmail: profile?.email || null,
        ownerName: profile?.name || null,
        name: data.name || 'Untitled Project',
        clientName: data.clientName || null,
        location: data.location || null,
        createdAt: data.createdAt || null,
        inspectionCount: inspectionsSnap.data().count,
      };
    })
  );

  summaries.sort((a, b) => {
    const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return bTime - aTime;
  });

  return summaries;
}

/**
 * Get a single project's details
 */
export async function getProjectById(
  userId: string,
  projectId: string
): Promise<AdminProjectSummary | null> {
  const docRef = db
    .collection('users')
    .doc(userId)
    .collection('projects')
    .doc(projectId);

  const docSnap = await docRef.get();
  if (!docSnap.exists) return null;

  const data = docSnap.data()!;
  const profileSnap = await db.collection('users').doc(userId).get();
  const profile = profileSnap.exists ? profileSnap.data() : null;

  const inspectionsSnap = await docRef.collection('inspections').count().get();

  return {
    id: docSnap.id,
    ownerId: userId,
    ownerEmail: profile?.email || null,
    ownerName: profile?.name || null,
    name: data.name || 'Untitled Project',
    clientName: data.clientName || null,
    location: data.location || null,
    createdAt: data.createdAt || null,
    inspectionCount: inspectionsSnap.data().count,
  };
}

/**
 * Delete a project AND its inspections subcollection
 */
export async function deleteProject(userId: string, projectId: string): Promise<void> {
  const projectRef = db
    .collection('users')
    .doc(userId)
    .collection('projects')
    .doc(projectId);

  // 1. Delete all inspections under the project (batched in chunks of 500)
  const inspectionsSnap = await projectRef.collection('inspections').get();

  const batchSize = 500;
  for (let i = 0; i < inspectionsSnap.docs.length; i += batchSize) {
    const batch = db.batch();
    inspectionsSnap.docs.slice(i, i + batchSize).forEach((doc) => batch.delete(doc.ref));
    await batch.commit();
  }

  // 2. Delete the project doc itself
  await projectRef.delete();
}