import { apiClient } from './client';
import type { AuthResponse, LoginPayload } from '../types/auth';

export const login = async (payload: LoginPayload): Promise<AuthResponse> => {
  const { data } = await apiClient.post<AuthResponse>('/auth/login', payload);
  return data;
};
