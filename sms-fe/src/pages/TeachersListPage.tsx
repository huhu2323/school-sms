import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { deleteTeacher, listTeachers } from '../api/teachers';
import { useAuth } from '../auth/AuthContext';
import type { Teacher } from '../types/teacher';
import { getAvatarUrl } from '../utils/avatar';

export function TeachersListPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadTeachers = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await listTeachers();
      setTeachers(data);
    } catch {
      setError('Could not load teachers.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadTeachers();
  }, []);

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this teacher?')) return;
    await deleteTeacher(id);
    setTeachers((prev) => prev.filter((teacher) => teacher.id !== id));
  };

  return (
    <div className="teachers-page">
      <div className="page-header">
        <div>
          <h1>Teachers</h1>
          <p>Faculty directory and login-capable teacher accounts.</p>
        </div>
        {isAdmin && (
          <Link to="/teachers/new" className="button-primary">
            <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
              person_add
            </span>
            Add teacher
          </Link>
        )}
      </div>

      {error && <p className="form-error">{error}</p>}

      <div className="panel">
        <div className="panel-header">
          <h3>Faculty</h3>
          <span className="cell-sub">{teachers.length} total</span>
        </div>
        {isLoading ? (
          <p style={{ padding: '1.5rem' }}>Loading teachers...</p>
        ) : teachers.length === 0 ? (
          <p style={{ padding: '1.5rem' }}>No teachers yet.</p>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Faculty Name</th>
                  <th>Employee ID</th>
                  <th>Department</th>
                  <th>Hired</th>
                  {isAdmin && <th style={{ textAlign: 'right' }}>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {teachers.map((teacher) => (
                  <tr key={teacher.id}>
                    <td>
                      <div className="cell-primary">
                        <img className="avatar avatar-sm" src={getAvatarUrl(teacher.id)} alt="" />
                        <div>
                          <p className="cell-name">
                            {teacher.firstName} {teacher.lastName}
                          </p>
                          <p className="cell-sub">{teacher.email}</p>
                        </div>
                      </div>
                    </td>
                    <td>{teacher.employeeId}</td>
                    <td>{teacher.department}</td>
                    <td>{teacher.hireDate}</td>
                    {isAdmin && (
                      <td className="row-actions">
                        <Link className="icon-button" to={`/teachers/${teacher.id}/edit`} title="Edit">
                          <span className="material-symbols-outlined">edit</span>
                        </Link>
                        <button
                          type="button"
                          className="icon-button"
                          onClick={() => handleDelete(teacher.id)}
                          title="Delete"
                        >
                          <span className="material-symbols-outlined">delete</span>
                        </button>
                      </td>
                    )}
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
