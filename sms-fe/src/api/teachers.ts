import { apiClient } from './client';
import type { NewTeacherPayload, Teacher, TeacherPayload } from '../types/teacher';

export const listTeachers = async (): Promise<Teacher[]> => {
  const { data } = await apiClient.get<Teacher[]>('/teachers');
  return data;
};

export const getTeacher = async (id: string): Promise<Teacher> => {
  const { data } = await apiClient.get<Teacher>(`/teachers/${id}`);
  return data;
};

export const createTeacher = async (payload: NewTeacherPayload): Promise<Teacher> => {
  const { data } = await apiClient.post<Teacher>('/teachers', payload);
  return data;
};

export const updateTeacher = async (id: string, payload: TeacherPayload): Promise<Teacher> => {
  const { data } = await apiClient.patch<Teacher>(`/teachers/${id}`, payload);
  return data;
};

export const deleteTeacher = async (id: string): Promise<void> => {
  await apiClient.delete(`/teachers/${id}`);
};
