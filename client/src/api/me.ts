import apiClient from './client';

export interface MeResponse {
  uid: string;
  email?: string;
  isAdmin: boolean;
}

export async function fetchMe(): Promise<MeResponse> {
  const res = await apiClient.get('/me');
  return res.data.user;
}