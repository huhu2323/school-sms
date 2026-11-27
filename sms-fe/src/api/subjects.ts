import { apiClient } from './client';
import type { Subject, SubjectPayload } from '../types/subject';

export const listSubjects = async (): Promise<Subject[]> => {
  const { data } = await apiClient.get<Subject[]>('/subjects');
  return data;
};

export const getSubject = async (id: string): Promise<Subject> => {
  const { data } = await apiClient.get<Subject>(`/subjects/${id}`);
  return data;
};

export const listSubjectsByStudent = async (studentId: string): Promise<Subject[]> => {
  const { data } = await apiClient.get<Subject[]>(`/subjects/by-student/${studentId}`);
  return data;
};

export const createSubject = async (payload: SubjectPayload): Promise<Subject> => {
  const { data } = await apiClient.post<Subject>('/subjects', payload);
  return data;
};

export const updateSubject = async (id: string, payload: SubjectPayload): Promise<Subject> => {
  const { data } = await apiClient.patch<Subject>(`/subjects/${id}`, payload);
  return data;
};

export const deleteSubject = async (id: string): Promise<void> => {
  await apiClient.delete(`/subjects/${id}`);
};

export const enrollStudent = async (subjectId: string, studentId: string): Promise<Subject> => {
  const { data } = await apiClient.post<Subject>(`/subjects/${subjectId}/enroll`, { studentId });
  return data;
};

export const unenrollStudent = async (subjectId: string, studentId: string): Promise<Subject> => {
  const { data } = await apiClient.delete<Subject>(`/subjects/${subjectId}/enroll/${studentId}`);
  return data;
};
