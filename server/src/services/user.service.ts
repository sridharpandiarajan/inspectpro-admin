import { auth, db } from '../config/firebase';

export interface AdminUserSummary {
  uid: string;
  email: string | undefined;
  displayName: string | undefined;
  disabled: boolean;
  emailVerified: boolean;
  createdAt: string;
  lastSignInAt: string | null;
  // From Firestore
  name: string | null;
  isAdmin: boolean;
  projectCount: number;
}

/**
 * List all users — joins Firebase Auth + Firestore profile data
 */
export async function listAllUsers(): Promise<AdminUserSummary[]> {
  // 1. Pull all users from Firebase Auth (paginated)
  const authUsers: any[] = [];
  let nextPageToken: string | undefined = undefined;

  do {
    const result = await auth.listUsers(1000, nextPageToken);
    authUsers.push(...result.users);
    nextPageToken = result.pageToken;
  } while (nextPageToken);

  // 2. For each user, fetch Firestore profile + project count in parallel
  const summaries = await Promise.all(
    authUsers.map(async (u): Promise<AdminUserSummary> => {
      const profileSnap = await db.collection('users').doc(u.uid).get();
      const profile = profileSnap.exists ? profileSnap.data() : null;

      // Count projects under this user
      const projectsSnap = await db
        .collection('users')
        .doc(u.uid)
        .collection('projects')
        .count()
        .get();

      return {
        uid: u.uid,
        email: u.email,
        displayName: u.displayName,
        disabled: u.disabled,
        emailVerified: u.emailVerified,
        createdAt: u.metadata.creationTime,
        lastSignInAt: u.metadata.lastSignInTime || null,
        name: profile?.name || null,
        isAdmin: profile?.isAdmin === true,
        projectCount: projectsSnap.data().count,
      };
    })
  );

  // Newest first
  summaries.sort((a, b) =>
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  return summaries;
}

/**
 * Get one user's full details
 */
export async function getUserById(uid: string): Promise<AdminUserSummary | null> {
  try {
    const u = await auth.getUser(uid);
    const profileSnap = await db.collection('users').doc(uid).get();
    const profile = profileSnap.exists ? profileSnap.data() : null;

    const projectsSnap = await db
      .collection('users')
      .doc(uid)
      .collection('projects')
      .count()
      .get();

    return {
      uid: u.uid,
      email: u.email,
      displayName: u.displayName,
      disabled: u.disabled,
      emailVerified: u.emailVerified,
      createdAt: u.metadata.creationTime,
      lastSignInAt: u.metadata.lastSignInTime || null,
      name: profile?.name || null,
      isAdmin: profile?.isAdmin === true,
      projectCount: projectsSnap.data().count,
    };
  } catch (err: any) {
    if (err.code === 'auth/user-not-found') return null;
    throw err;
  }
}

/**
 * Disable or enable a user account in Firebase Auth
 */
export async function setUserDisabled(uid: string, disabled: boolean): Promise<void> {
  await auth.updateUser(uid, { disabled });
}

/**
 * Promote/demote — toggles isAdmin in Firestore
 */
export async function setUserAdminFlag(uid: string, isAdmin: boolean): Promise<void> {
  // Make sure user exists in Auth first
  await auth.getUser(uid);

  await db.collection('users').doc(uid).set(
    {
      isAdmin,
      updatedAt: new Date().toISOString(),
    },
    { merge: true }
  );
}

/**
 * Delete user from both Firebase Auth AND Firestore (profile doc)
 * Note: this does NOT delete their projects/inspections/reports data
 *       (we'll handle cascade deletion separately as a deliberate admin action)
 */
export async function deleteUser(uid: string): Promise<void> {
  await auth.deleteUser(uid);
  await db.collection('users').doc(uid).delete();
}