import { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { logout as apiLogout } from '../../services/auth';
import { getInitials } from '../../utils/helpers';
import { sounds } from '../../utils/soundEffects';
import CustomCursor from '../common/CustomCursor';

// Inline SVG archway logo mark
function ArchMark({ size = 24 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect x="4" y="6" width="5" height="22" fill="#f0ece5" />
      <rect x="23" y="6" width="5" height="22" fill="#f0ece5" />
      <rect x="4" y="6" width="24" height="5" fill="#f0ece5" />
      <rect x="4" y="29" width="24" height="2" fill="#d9654c" />
    </svg>
  );
}

function SunIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="5" />
      <line x1="12" y1="1" x2="12" y2="3" />
      <line x1="12" y1="21" x2="12" y2="23" />
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
      <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
      <line x1="1" y1="12" x2="3" y2="12" />
      <line x1="21" y1="12" x2="23" y2="12" />
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
      <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  );
}

function VolumeIcon({ muted }) {
  if (muted) {
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
        <line x1="23" y1="9" x2="17" y2="15" />
        <line x1="17" y1="9" x2="23" y2="15" />
      </svg>
    );
  }
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
      <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07" />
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
  const { isDark, toggleTheme } = useTheme();
  const [isMuted, setIsMuted] = useState(() => sounds.isMuted());
  const navigate = useNavigate();
  const isAdmin = user?.role === 'ADMIN';
  const navItems = isAdmin ? ADMIN_NAV : RESIDENT_NAV;

  const handleSoundToggle = () => {
    const nextMuted = sounds.toggleMute();
    setIsMuted(nextMuted);
  };

  async function handleLogout() {
    sounds.playClick();
    try { await apiLogout(); } catch {}
    signOut();
    navigate('/login');
  }

  return (
    <div className="app-shell">
      {/* Custom Magnetic Cursor */}
      <CustomCursor />

      <aside className="app-sidebar" role="navigation" aria-label="Main navigation">
        {/* Brand Header */}
        <div className="sidebar-brand">
          <div className="sidebar-brand__left">
            <ArchMark size={26} />
            <div className="sidebar-brand__text">
              <span className="sidebar-brand__the">The</span>
              <span className="sidebar-brand__name">Common Room</span>
            </div>
          </div>

          {/* Quick Action Switches (Theme & Sound) */}
          <div style={{ display: 'flex', gap: '4px' }}>
            <button
              className="theme-toggle-btn"
              onClick={handleSoundToggle}
              title={isMuted ? 'Unmute tactile sound effects' : 'Mute sound effects'}
              aria-label="Toggle sound effects"
            >
              <VolumeIcon muted={isMuted} />
            </button>

            <button
              className="theme-toggle-btn"
              onClick={() => {
                sounds.playClick();
                toggleTheme();
              }}
              title={isDark ? 'Switch to warm linen theme' : 'Switch to dark theme'}
              aria-label="Toggle dark/light theme"
            >
              {isDark ? <SunIcon /> : <MoonIcon />}
            </button>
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
              onClick={() => sounds.playClick()}
              onMouseEnter={() => sounds.playHover()}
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
              <div className="sidebar-user__role">
                {isAdmin ? 'Admin' : user?.apartmentNumber ? `Apt ${user.apartmentNumber}` : 'Resident'}
              </div>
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
