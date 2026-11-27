import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { resolveAssetUrl } from '../api/client';
import { deleteStudent, listStudents } from '../api/students';
import { useAuth } from '../auth/AuthContext';
import { StudentIdCard } from '../components/StudentIdCard';
import type { Student } from '../types/student';

export function StudentsListPage() {
  const { user } = useAuth();
  const canManageStudents = user?.role === 'admin' || user?.role === 'registrar';
  const [students, setStudents] = useState<Student[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [idCardStudent, setIdCardStudent] = useState<Student | null>(null);

  const loadStudents = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await listStudents();
      setStudents(data);
    } catch {
      setError('Could not load students.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadStudents();
  }, []);

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this student?')) return;
    await deleteStudent(id);
    setStudents((prev) => prev.filter((student) => student.id !== id));
  };

  return (
    <div className="students-page">
      <div className="page-header">
        <div>
          <h1>Students</h1>
          <p>Manage enrolled students and their records.</p>
        </div>
        {canManageStudents && (
          <Link to="/students/new" className="button-primary">
            <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
              person_add
            </span>
            Add student
          </Link>
        )}
      </div>

      {error && <p className="form-error">{error}</p>}

      <div className="panel">
        <div className="panel-header">
          <h3>All Students</h3>
          <span className="cell-sub">{students.length} total</span>
        </div>
        {isLoading ? (
          <p style={{ padding: '1.5rem' }}>Loading students...</p>
        ) : students.length === 0 ? (
          <p style={{ padding: '1.5rem' }}>No students yet.</p>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Grade / Section</th>
                  <th>Guardian Contact</th>
                  <th>Enrolled</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {students.map((student) => (
                  <tr key={student.id}>
                    <td>
                      <div className="cell-primary">
                        {student.photoUrl ? (
                          <img className="avatar avatar-sm" src={resolveAssetUrl(student.photoUrl)} alt="" />
                        ) : (
                          <div className="avatar avatar-sm avatar-fallback">
                            {student.firstName[0]}
                            {student.lastName[0]}
                          </div>
                        )}
                        <div>
                          <Link className="cell-name" to={`/students/${student.id}`}>
                            {student.firstName} {student.lastName}
                          </Link>
                          <p className="cell-sub">{student.studentId}</p>
                        </div>
                      </div>
                    </td>
                    <td>
                      Grade {student.gradeLevel} · {student.section}
                    </td>
                    <td>{student.parentMobile}</td>
                    <td>{student.enrollmentDate}</td>
                    <td className="row-actions">
                      <Link className="icon-button" to={`/students/${student.id}`} title="View">
                        <span className="material-symbols-outlined">visibility</span>
                      </Link>
                      <button type="button" className="icon-button" onClick={() => setIdCardStudent(student)} title="Generate ID">
                        <span className="material-symbols-outlined">badge</span>
                      </button>
                      {canManageStudents && (
                        <>
                          <Link className="icon-button" to={`/students/${student.id}/edit`} title="Edit">
                            <span className="material-symbols-outlined">edit</span>
                          </Link>
                          <button
                            type="button"
                            className="icon-button"
                            onClick={() => handleDelete(student.id)}
                            title="Delete"
                          >
                            <span className="material-symbols-outlined">delete</span>
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {idCardStudent && <StudentIdCard student={idCardStudent} onClose={() => setIdCardStudent(null)} />}
    </div>
  );
}
