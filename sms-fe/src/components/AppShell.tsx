import type { ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import type { Role } from '../types/auth';
import { getAvatarUrl } from '../utils/avatar';

interface NavItem {
  to: string;
  icon: string;
  label: string;
  roles?: Role[];
}

const NAV_ITEMS: NavItem[] = [
  { to: '/dashboard', icon: 'dashboard', label: 'Dashboard' },
  { to: '/users', icon: 'manage_accounts', label: 'User Management', roles: ['admin'] },
  { to: '/students', icon: 'school', label: 'Students' },
  { to: '/subjects', icon: 'book', label: 'Subjects' },
  { to: '/teachers', icon: 'person_4', label: 'Teachers' },
];

const BOTTOM_NAV_ITEMS: NavItem[] = [
  { to: '/dashboard', icon: 'dashboard', label: 'Dashboard' },
  { to: '/students', icon: 'school', label: 'Students' },
  { to: '/subjects', icon: 'book', label: 'Subjects' },
  { to: '/teachers', icon: 'person_4', label: 'Teachers' },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const visibleNavItems = NAV_ITEMS.filter((item) => !item.roles || (user && item.roles.includes(user.role)));

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="sidebar-brand-mark">
            <span className="material-symbols-outlined">school</span>
          </div>
          <div>
            <h1>EduManager</h1>
            <p>Admin Console</p>
          </div>
        </div>
        <nav className="sidebar-nav">
          {visibleNavItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`sidebar-nav-item${location.pathname.startsWith(item.to) ? ' active' : ''}`}
            >
              <span className="material-symbols-outlined">{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>
        <div className="sidebar-footer">
          <button type="button" className="sidebar-footer-link danger" onClick={handleLogout}>
            <span className="material-symbols-outlined">logout</span>
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <header className="topbar">
        <div className="topbar-search">
          <span className="material-symbols-outlined">search</span>
          <input type="text" placeholder="Search records, students, or events..." />
        </div>
        <div className="topbar-actions">
          <div className="topbar-icon-group">
            <button type="button" className="topbar-icon-button">
              <span className="material-symbols-outlined">notifications</span>
            </button>
            <button type="button" className="topbar-icon-button">
              <span className="material-symbols-outlined">help</span>
            </button>
          </div>
          <div className="topbar-divider" />
          {user && (
            <div className="topbar-profile">
              <div>
                <p className="topbar-profile-name">{user.name}</p>
                <p className="topbar-profile-role">{user.role}</p>
              </div>
              <img className="avatar" src={getAvatarUrl(user.id)} alt="" />
            </div>
          )}
        </div>
      </header>

      <main className="app-main">{children}</main>

      <nav className="bottom-nav">
        {BOTTOM_NAV_ITEMS.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className={`bottom-nav-item${location.pathname.startsWith(item.to) ? ' active' : ''}`}
          >
            <span className="material-symbols-outlined">{item.icon}</span>
            <span>{item.label}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
