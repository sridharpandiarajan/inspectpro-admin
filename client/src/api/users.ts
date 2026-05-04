import apiClient from './client';

export interface AdminUserSummary {
  uid: string;
  email?: string;
  displayName?: string;
  disabled: boolean;
  emailVerified: boolean;
  createdAt: string;
  lastSignInAt: string | null;
  name: string | null;
  isAdmin: boolean;
  projectCount: number;
}

export async function fetchUsers(): Promise<AdminUserSummary[]> {
  const res = await apiClient.get('/users');
  return res.data.users;
}

export async function fetchUser(uid: string): Promise<AdminUserSummary> {
  const res = await apiClient.get(`/users/${uid}`);
  return res.data.user;
}

export async function setUserDisabled(uid: string, disabled: boolean): Promise<void> {
  await apiClient.patch(`/users/${uid}/disabled`, { disabled });
}

export async function setUserAdmin(uid: string, isAdmin: boolean): Promise<void> {
  await apiClient.patch(`/users/${uid}/admin`, { isAdmin });
}

export async function deleteUser(uid: string): Promise<void> {
  await apiClient.delete(`/users/${uid}`);
}