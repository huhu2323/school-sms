import { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { listStudents } from '../api/students';
import { createSubject, enrollStudent, getSubject, unenrollStudent, updateSubject } from '../api/subjects';
import { listTeachers } from '../api/teachers';
import { useAuth } from '../auth/AuthContext';
import type { Student } from '../types/student';
import type { SubjectPayload } from '../types/subject';
import type { Teacher } from '../types/teacher';

const emptyForm: SubjectPayload = {
  name: '',
  code: '',
  description: '',
  teacherId: '',
};

export function SubjectFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [form, setForm] = useState<SubjectPayload>(emptyForm);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [enrolledStudents, setEnrolledStudents] = useState<Student[]>([]);
  const [allStudents, setAllStudents] = useState<Student[]>([]);
  const [studentToEnroll, setStudentToEnroll] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enrollError, setEnrollError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([listTeachers(), listStudents(), id ? getSubject(id) : Promise.resolve(null)])
      .then(([teacherList, studentList, subject]) => {
        setTeachers(teacherList);
        setAllStudents(studentList);
        if (subject) {
          setForm({
            name: subject.name,
            code: subject.code,
            description: subject.description ?? '',
            teacherId: subject.teacherId ?? '',
          });
          setEnrolledStudents(subject.students ?? []);
        }
      })
      .catch(() => setError('Could not load subject.'))
      .finally(() => setIsLoading(false));
  }, [id]);

  const handleChange =
    (field: keyof SubjectPayload) => (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      setForm((prev) => ({ ...prev, [field]: event.target.value }));
    };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const payload = { ...form, teacherId: form.teacherId || undefined };
      if (isEditing && id) {
        await updateSubject(id, payload);
      } else {
        await createSubject(payload);
      }
      navigate('/subjects');
    } catch {
      setError('Could not save subject.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEnroll = async () => {
    if (!id || !studentToEnroll) return;
    setEnrollError(null);
    try {
      const updated = await enrollStudent(id, studentToEnroll);
      setEnrolledStudents(updated.students ?? []);
      setStudentToEnroll('');
    } catch {
      setEnrollError('Could not enroll student.');
    }
  };

  const handleUnenroll = async (studentId: string) => {
    if (!id) return;
    setEnrollError(null);
    try {
      const updated = await unenrollStudent(id, studentId);
      setEnrolledStudents(updated.students ?? []);
    } catch {
      setEnrollError('Could not unenroll student.');
    }
  };

  if (isLoading) {
    return <p>Loading...</p>;
  }

  const availableStudents = allStudents.filter(
    (student) => !enrolledStudents.some((enrolled) => enrolled.id === student.id),
  );

  return (
    <div className="subject-form-page">
      <div className="page-header">
        <div>
          <h1>{isEditing ? 'Edit subject' : 'Add subject'}</h1>
        </div>
      </div>
      {error && <p className="form-error">{error}</p>}

      {isAdmin ? (
        <form className="entity-form panel panel-padded" onSubmit={handleSubmit}>
          <label>
            Name
            <input value={form.name} onChange={handleChange('name')} required />
          </label>
          <label>
            Code
            <input value={form.code} onChange={handleChange('code')} required />
          </label>
          <label>
            Description
            <input value={form.description} onChange={handleChange('description')} />
          </label>
          <label>
            Teacher
            <select value={form.teacherId} onChange={handleChange('teacherId')}>
              <option value="">Unassigned</option>
              {teachers.map((teacher) => (
                <option key={teacher.id} value={teacher.id}>
                  {teacher.firstName} {teacher.lastName}
                </option>
              ))}
            </select>
          </label>
          <div className="form-actions">
            <button type="submit" className="button-primary" disabled={isSubmitting}>
              {isSubmitting ? 'Saving...' : 'Save'}
            </button>
            <button type="button" className="button-secondary" onClick={() => navigate('/subjects')}>
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <div className="subject-summary panel panel-padded">
          <p>
            <strong>{form.name}</strong> ({form.code})
          </p>
          {form.description && <p>{form.description}</p>}
        </div>
      )}

      {isEditing && (
        <div className="subject-enrollment panel panel-padded">
          <h4>Enrolled students</h4>
          {enrollError && <p className="form-error">{enrollError}</p>}
          {enrolledStudents.length === 0 ? (
            <p>No students enrolled yet.</p>
          ) : (
            <ul className="enrolled-students-list">
              {enrolledStudents.map((student) => (
                <li key={student.id}>
                  {student.firstName} {student.lastName}
                  <button type="button" onClick={() => handleUnenroll(student.id)}>
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="enroll-student-picker">
            <select value={studentToEnroll} onChange={(event) => setStudentToEnroll(event.target.value)}>
              <option value="">Select a student...</option>
              {availableStudents.map((student) => (
                <option key={student.id} value={student.id}>
                  {student.firstName} {student.lastName}
                </option>
              ))}
            </select>
            <button type="button" onClick={handleEnroll} disabled={!studentToEnroll}>
              Enroll
            </button>
          </div>
        </div>
      )}

      {!isAdmin && (
        <div className="form-actions">
          <button type="button" onClick={() => navigate('/subjects')}>
            Back
          </button>
        </div>
      )}
    </div>
  );
}
