import { apiClient } from './client';
import type { ManagedUser, Role } from '../types/user';

export const listUsers = async (): Promise<ManagedUser[]> => {
  const { data } = await apiClient.get<ManagedUser[]>('/users');
  return data;
};

export const updateUserRole = async (id: string, role: Role): Promise<ManagedUser> => {
  const { data } = await apiClient.patch<ManagedUser>(`/users/${id}/role`, { role });
  return data;
};
