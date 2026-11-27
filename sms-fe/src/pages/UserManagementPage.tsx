import { useEffect, useState } from 'react';
import { listUsers, updateUserRole } from '../api/users';
import type { ManagedUser, Role } from '../types/user';
import { getAvatarUrl } from '../utils/avatar';

const ROLES: Role[] = ['admin', 'teacher', 'registrar'];

export function UserManagementPage() {
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  const loadUsers = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await listUsers();
      setUsers(data);
    } catch {
      setError('Could not load users.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleRoleChange = async (id: string, role: Role) => {
    setSavingId(id);
    try {
      const updated = await updateUserRole(id, role);
      setUsers((prev) => prev.map((u) => (u.id === id ? updated : u)));
    } catch {
      setError('Could not update role.');
    } finally {
      setSavingId(null);
    }
  };

  const counts = ROLES.reduce<Record<Role, number>>(
    (acc, role) => {
      acc[role] = users.filter((u) => u.role === role).length;
      return acc;
    },
    { admin: 0, teacher: 0, registrar: 0 },
  );

  return (
    <div className="user-management-page">
      <div className="page-header">
        <div>
          <h1>User Management</h1>
          <p>Configure user access levels and roles across the institution.</p>
        </div>
      </div>

      {error && <p className="form-error">{error}</p>}

      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-card-top">
            <div className="stat-icon">
              <span className="material-symbols-outlined">group</span>
            </div>
          </div>
          <p className="stat-label">Total Users</p>
          <h3 className="stat-value">{users.length}</h3>
        </div>
        <div className="stat-card">
          <div className="stat-card-top">
            <div className="stat-icon tertiary">
              <span className="material-symbols-outlined">admin_panel_settings</span>
            </div>
          </div>
          <p className="stat-label">Admins</p>
          <h3 className="stat-value">{counts.admin}</h3>
        </div>
        <div className="stat-card">
          <div className="stat-card-top">
            <div className="stat-icon secondary">
              <span className="material-symbols-outlined">person_4</span>
            </div>
          </div>
          <p className="stat-label">Teachers</p>
          <h3 className="stat-value">{counts.teacher}</h3>
        </div>
        <div className="stat-card">
          <div className="stat-card-top">
            <div className="stat-icon">
              <span className="material-symbols-outlined">badge</span>
            </div>
          </div>
          <p className="stat-label">Registrars</p>
          <h3 className="stat-value">{counts.registrar}</h3>
        </div>
      </div>

      <div className="panel">
        <div className="panel-header">
          <h3>System Access List</h3>
        </div>
        {isLoading ? (
          <p style={{ padding: '1.5rem' }}>Loading users...</p>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role</th>
                  <th>Joined</th>
                  <th style={{ textAlign: 'right' }}>Change Role</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div className="cell-primary">
                        <img className="avatar avatar-sm" src={getAvatarUrl(u.id)} alt="" />
                        <div>
                          <p className="cell-name">{u.name}</p>
                          <p className="cell-sub">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={`badge badge-${u.role}`}>{u.role}</span>
                    </td>
                    <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                    <td className="row-actions" style={{ justifyContent: 'flex-end' }}>
                      <select
                        value={u.role}
                        disabled={savingId === u.id}
                        onChange={(event) => handleRoleChange(u.id, event.target.value as Role)}
                      >
                        {ROLES.map((role) => (
                          <option key={role} value={role}>
                            {role}
                          </option>
                        ))}
                      </select>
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
