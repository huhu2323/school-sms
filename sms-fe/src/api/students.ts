import { apiClient } from './client';
import type { Student, StudentLog, StudentPayload } from '../types/student';

export const listStudents = async (): Promise<Student[]> => {
  const { data } = await apiClient.get<Student[]>('/students');
  return data;
};

export const getStudent = async (id: string): Promise<Student> => {
  const { data } = await apiClient.get<Student>(`/students/${id}`);
  return data;
};

export const createStudent = async (payload: StudentPayload): Promise<Student> => {
  const { data } = await apiClient.post<Student>('/students', payload);
  return data;
};

export const updateStudent = async (id: string, payload: StudentPayload): Promise<Student> => {
  const { data } = await apiClient.patch<Student>(`/students/${id}`, payload);
  return data;
};

export const deleteStudent = async (id: string): Promise<void> => {
  await apiClient.delete(`/students/${id}`);
};

export const getStudentLogs = async (id: string): Promise<StudentLog[]> => {
  const { data } = await apiClient.get<StudentLog[]>(`/students/${id}/logs`);
  return data;
};

export const uploadStudentPhoto = async (id: string, file: File): Promise<Student> => {
  const formData = new FormData();
  formData.append('photo', file);
  const { data } = await apiClient.post<Student>(`/students/${id}/photo`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
};
