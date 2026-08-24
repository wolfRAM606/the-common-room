import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { logout as apiLogout } from '../../services/auth';
import { getInitials } from '../../utils/helpers';

// Inline SVG archway logo mark
function ArchMark({ size = 24 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect x="4" y="6" width="5" height="22" fill="#f0ece5"/>
      <rect x="23" y="6" width="5" height="22" fill="#f0ece5"/>
      <rect x="4" y="6" width="24" height="5" fill="#f0ece5"/>
      <rect x="4" y="29" width="24" height="2" fill="#b5503a"/>
    </svg>
  );
}

const RESIDENT_NAV = [
  { to: '/overview', label: 'Overview' },
  { to: '/complaints', label: 'My Complaints' },
  { to: '/complaints/new', label: 'New Complaint' },
  { to: '/notices', label: 'Notice Board' },
  { to: '/profile', label: 'Profile' },
];

const ADMIN_NAV = [
  { to: '/admin/operations', label: 'Operations' },
  { to: '/admin/complaints', label: 'Complaints' },
  { to: '/admin/notices', label: 'Notices' },
  { to: '/admin/analytics', label: 'Analytics' },
  { to: '/admin/settings', label: 'Settings' },
];

export default function AppShell() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'ADMIN';
  const navItems = isAdmin ? ADMIN_NAV : RESIDENT_NAV;

  async function handleLogout() {
    try { await apiLogout(); } catch {}
    signOut();
    navigate('/login');
  }

  return (
    <div className="app-shell">
      <aside className="app-sidebar" role="navigation" aria-label="Main navigation">
        {/* Brand */}
        <div className="sidebar-brand">
          <ArchMark size={28} />
          <div className="sidebar-brand__text">
            <span className="sidebar-brand__the">The</span>
            <span className="sidebar-brand__name">Common Room</span>
          </div>
        </div>

        {/* Navigation */}
        <nav className="sidebar-nav">
          {isAdmin && <div className="sidebar-section">Operations</div>}
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
              end={item.to === '/overview' || item.to === '/admin/operations'}
            >
              <span className="nav-item__dot" aria-hidden="true" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Footer */}
        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="sidebar-user__avatar" aria-hidden="true">
              {getInitials(user?.name)}
            </div>
            <div className="sidebar-user__info">
              <div className="sidebar-user__name">{user?.name}</div>
              <div className="sidebar-user__role">{isAdmin ? 'Admin' : user?.apartmentNumber || 'Resident'}</div>
            </div>
          </div>
          <button
            className="btn btn--ghost"
            onClick={handleLogout}
            style={{ width: '100%', justifyContent: 'flex-start', marginTop: '4px', fontSize: '13px', color: 'var(--text-on-dark-muted)' }}
          >
            Sign out
          </button>
        </div>
      </aside>

      <main className="app-main">
        <div className="app-content">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
