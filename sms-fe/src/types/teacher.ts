export interface Teacher {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  employeeId: string;
  department?: string;
  hireDate: string;
  createdAt: string;
  updatedAt: string;
}

export type TeacherPayload = Omit<Teacher, 'id' | 'createdAt' | 'updatedAt'>;
export type NewTeacherPayload = TeacherPayload & { password: string };
