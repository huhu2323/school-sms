import type { Student } from './student';
import type { Teacher } from './teacher';

export interface Subject {
  id: string;
  name: string;
  code: string;
  description?: string;
  teacherId?: string;
  teacher?: Teacher;
  students?: Student[];
  createdAt: string;
  updatedAt: string;
}

export type SubjectPayload = Omit<Subject, 'id' | 'teacher' | 'students' | 'createdAt' | 'updatedAt'>;
