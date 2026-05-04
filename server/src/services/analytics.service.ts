import { db, auth } from '../config/firebase';

export interface AnalyticsSummary {
  users: {
    total: number;
    admins: number;
    disabled: number;
    activeLast7Days: number;
  };
  projects: {
    total: number;
  };
  inspections: {
    total: number;
    last7Days: number;
    last30Days: number;
    syncedRatio: number; // 0..1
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

export async function getAnalytics(): Promise<AnalyticsSummary> {
  const now = Date.now();
  const sevenDaysAgo = now - 7 * 24 * 60 * 60 * 1000;
  const thirtyDaysAgo = now - 30 * 24 * 60 * 60 * 1000;

  // ─────────────────────────────────────────────
  // 1. Pull everything in parallel
  // ─────────────────────────────────────────────
  const [authUsersResult, profilesSnap, projectsSnap, inspectionsSnap] =
    await Promise.all([
      auth.listUsers(1000),
      db.collection('users').get(),
      db.collectionGroup('projects').get(),
      db.collectionGroup('inspections').get(),
    ]);

  const authUsers = authUsersResult.users;

  // Build a profiles map for fast lookup
  const profileMap = new Map<string, any>();
  profilesSnap.docs.forEach((doc) => {
    profileMap.set(doc.id, doc.data());
  });

  // ─────────────────────────────────────────────
  // 2. User stats
  // ─────────────────────────────────────────────
  let admins = 0;
  let disabled = 0;
  let activeLast7Days = 0;

  authUsers.forEach((u) => {
    if (u.disabled) disabled += 1;

    const profile = profileMap.get(u.uid);
    if (profile?.isAdmin === true) admins += 1;

    const lastSignIn = u.metadata.lastSignInTime;
    if (lastSignIn && new Date(lastSignIn).getTime() >= sevenDaysAgo) {
      activeLast7Days += 1;
    }
  });

  // ─────────────────────────────────────────────
  // 3. Project + inspection stats
  // ─────────────────────────────────────────────
  // Build a project name map (key: ownerId/projectId → name)
  const projectNameMap = new Map<string, string>();
  projectsSnap.docs.forEach((doc) => {
    const segments = doc.ref.path.split('/');
    const ownerId = segments[1];
    const data = doc.data();
    if (ownerId && data.name) {
      projectNameMap.set(`${ownerId}/${doc.id}`, data.name);
    }
  });

  // Walk inspections once and tally everything we need
  let last7 = 0;
  let last30 = 0;
  let syncedCount = 0;

  const ownerCounts = new Map<string, number>();
  const levelCounts = new Map<string, number>();
  const objectCounts = new Map<string, number>();

  // Collect for "recent" sort
  const allInspections = inspectionsSnap.docs.map((doc) => {
    const data = doc.data();
    const segments = doc.ref.path.split('/');
    const ownerId = segments[1] || '';
    const projectId = segments[3] || '';

    const createdAt = data.createdAt || null;
    const createdMs = createdAt ? new Date(createdAt).getTime() : 0;

    if (createdMs >= sevenDaysAgo) last7 += 1;
    if (createdMs >= thirtyDaysAgo) last30 += 1;
    if (data.isSynced === true) syncedCount += 1;

    ownerCounts.set(ownerId, (ownerCounts.get(ownerId) || 0) + 1);

    const level = (data.level as string) || 'Unspecified';
    const object = (data.object as string) || 'Unspecified';
    levelCounts.set(level, (levelCounts.get(level) || 0) + 1);
    objectCounts.set(object, (objectCounts.get(object) || 0) + 1);

    return {
      id: doc.id,
      ownerId,
      projectId,
      level,
      object,
      imageUrl: data.imageUrl || null,
      createdAt,
      createdMs,
    };
  });

  const total = allInspections.length;
  const syncedRatio = total > 0 ? syncedCount / total : 0;

  // ─────────────────────────────────────────────
  // 4. Top 5 users by inspection count
  // ─────────────────────────────────────────────
  const topUsersByInspections = Array.from(ownerCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([uid, count]) => {
      const profile = profileMap.get(uid);
      const authUser = authUsers.find((u) => u.uid === uid);
      return {
        uid,
        name: profile?.name || null,
        email: profile?.email || authUser?.email || null,
        count,
      };
    });

  // ─────────────────────────────────────────────
  // 5. Build sorted breakdowns
  // ─────────────────────────────────────────────
  const byLevel = Array.from(levelCounts.entries())
    .map(([level, count]) => ({ level, count }))
    .sort((a, b) => b.count - a.count);

  const byObject = Array.from(objectCounts.entries())
    .map(([object, count]) => ({ object, count }))
    .sort((a, b) => b.count - a.count);

  // ─────────────────────────────────────────────
  // 6. 5 most recent inspections (for activity feed)
  // ─────────────────────────────────────────────
  const recentInspections = allInspections
    .sort((a, b) => b.createdMs - a.createdMs)
    .slice(0, 5)
    .map((i) => {
      const profile = profileMap.get(i.ownerId);
      return {
        id: i.id,
        ownerId: i.ownerId,
        ownerName: profile?.name || null,
        projectId: i.projectId,
        projectName: projectNameMap.get(`${i.ownerId}/${i.projectId}`) || null,
        level: i.level,
        object: i.object,
        imageUrl: i.imageUrl,
        createdAt: i.createdAt,
      };
    });

  return {
    users: {
      total: authUsers.length,
      admins,
      disabled,
      activeLast7Days,
    },
    projects: {
      total: projectsSnap.size,
    },
    inspections: {
      total,
      last7Days: last7,
      last30Days: last30,
      syncedRatio,
    },
    topUsersByInspections,
    byLevel,
    byObject,
    recentInspections,
  };
}