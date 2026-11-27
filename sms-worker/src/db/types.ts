import type { Role } from '../auth/role';

export interface UserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: Role;
  created_at: string;
}

export interface TeacherRow {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  employee_id: string;
  department: string | null;
  hire_date: string;
  user_id: string;
  created_at: string;
  updated_at: string;
}

export interface SubjectRow {
  id: string;
  name: string;
  code: string;
  description: string | null;
  teacher_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface StudentLogRow {
  id: string;
  student_id: string;
  action: string;
  message: string | null;
  created_at: string;
}

export interface StudentRow {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  date_of_birth: string;
  grade_level: string;
  phone: string | null;
  address: string | null;
  enrollment_date: string;
  year: string;
  section: string;
  student_id: string;
  parent_mobile: string | null;
  photo_url: string | null;
  created_at: string;
  updated_at: string;
}
