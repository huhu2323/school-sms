export interface Student {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  dateOfBirth: string;
  gradeLevel: string;
  phone?: string;
  address?: string;
  enrollmentDate: string;
  year: string;
  section: string;
  studentId: string;
  parentMobile: string;
  photoUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export type StudentPayload = Omit<Student, 'id' | 'photoUrl' | 'createdAt' | 'updatedAt'>;

export interface StudentLog {
  id: string;
  action: string;
  message?: string;
  createdAt: string;
}
