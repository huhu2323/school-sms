import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { deleteSubject, listSubjects } from '../api/subjects';
import { useAuth } from '../auth/AuthContext';
import type { Subject } from '../types/subject';

export function SubjectsListPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const canManageEnrollment = user?.role === 'admin' || user?.role === 'registrar';
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSubjects = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await listSubjects();
      setSubjects(data);
    } catch {
      setError('Could not load subjects.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadSubjects();
  }, []);

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this subject?')) return;
    await deleteSubject(id);
    setSubjects((prev) => prev.filter((subject) => subject.id !== id));
  };

  return (
    <div className="subjects-page">
      <div className="page-header">
        <div>
          <h1>Subjects</h1>
          <p>Courses, teacher assignments, and student enrollment.</p>
        </div>
        {isAdmin && (
          <Link to="/subjects/new" className="button-primary">
            <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
              add
            </span>
            Add subject
          </Link>
        )}
      </div>

      {error && <p className="form-error">{error}</p>}

      <div className="panel">
        <div className="panel-header">
          <h3>Course Catalog</h3>
          <span className="cell-sub">{subjects.length} total</span>
        </div>
        {isLoading ? (
          <p style={{ padding: '1.5rem' }}>Loading subjects...</p>
        ) : subjects.length === 0 ? (
          <p style={{ padding: '1.5rem' }}>No subjects yet.</p>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Subject</th>
                  <th>Teacher</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {subjects.map((subject) => (
                  <tr key={subject.id}>
                    <td>
                      <p className="cell-name">{subject.name}</p>
                      <p className="cell-sub">{subject.code}</p>
                    </td>
                    <td>{subject.teacher ? `${subject.teacher.firstName} ${subject.teacher.lastName}` : '—'}</td>
                    <td>
                      <span className={`badge ${subject.teacherId ? 'badge-assigned' : 'badge-unassigned'}`}>
                        {subject.teacherId ? 'Assigned' : 'Unassigned'}
                      </span>
                    </td>
                    <td className="row-actions">
                      {canManageEnrollment && (
                        <Link className="icon-button" to={`/subjects/${subject.id}/edit`} title="Edit">
                          <span className="material-symbols-outlined">edit</span>
                        </Link>
                      )}
                      {isAdmin && (
                        <button
                          type="button"
                          className="icon-button"
                          onClick={() => handleDelete(subject.id)}
                          title="Delete"
                        >
                          <span className="material-symbols-outlined">delete</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
