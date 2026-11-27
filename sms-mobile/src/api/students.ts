import { apiClient } from './client';
import type { Student } from '../types/student';

export type ScanAlertReason = 'not_configured' | 'no_parent_mobile' | 'send_failed';

export interface ScanAlertResult {
  sent: boolean;
  reason?: ScanAlertReason;
}

export interface ScanResponse {
  student: Student;
  sms: ScanAlertResult;
}

export const scanStudentId = async (studentId: string): Promise<ScanResponse> => {
  const { data } = await apiClient.get<ScanResponse>(`/students/lookup/${encodeURIComponent(studentId)}`);
  return data;
};
