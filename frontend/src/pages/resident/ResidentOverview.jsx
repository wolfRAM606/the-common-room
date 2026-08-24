import { Suspense, lazy, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { listComplaints } from '../../services/complaints';
import { listNotices } from '../../services/notices';
import { formatDate, formatRelative, statusClass, statusLabel, priorityClass, formatOverdueDays } from '../../utils/helpers';
import AnimatedCounter from '../../components/common/AnimatedCounter';

const FloorPlanScene = lazy(() => import('../../components/three/FloorPlanScene'));

export default function ResidentOverview() {
  const { user } = useAuth();
  const [complaints, setComplaints] = useState([]);
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      listComplaints({ limit: 50 }),
      listNotices(),
    ]).then(([cd, nd]) => {
      setComplaints(cd.complaints || []);
      setNotices(nd || []);
    }).catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const active = complaints.filter(c => c.status !== 'RESOLVED');
  const open = complaints.filter(c => c.status === 'OPEN');
  const inProgress = complaints.filter(c => c.status === 'IN_PROGRESS');
  const resolved = complaints.filter(c => c.status === 'RESOLVED');
  const overdue = complaints.filter(c => c.overdue);
  const importantNotices = notices.filter(n => n.important);
  const recent = [...complaints].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)).slice(0, 4);

  if (loading) return <div className="page-loading"><div className="spinner spinner--lg" /><span>Loading your overview...</span></div>;

  return (
    <div>
      {/* Header */}
      <div className="page-header">
        <div className="page-header__left">
          <div className="page-header__eyebrow">
            <span className="pulse-indicator" style={{ marginRight: '6px' }} />
            Resident Portal
          </div>
          <h1 className="page-title">Welcome back, {user?.name}</h1>
          {user?.apartmentNumber && (
            <div className="meta" style={{ marginTop: '4px' }}>Apartment Unit {user.apartmentNumber}</div>
          )}
        </div>
        <div className="page-header__actions">
          <Link to="/complaints/new" className="btn btn--primary">Report an issue</Link>
        </div>
      </div>

      {/* 3D Floor Plan Background + Metrics Overlay */}
      <div className="interactive-card" style={{ position: 'relative', borderRadius: 'var(--radius-md)', overflow: 'hidden', marginBottom: 'var(--sp-6)', border: '1px solid var(--border)' }}>
        {/* 3D scene as dynamic background */}
        <div style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: '45%', opacity: 0.55 }}>
          <Suspense fallback={null}>
            <FloorPlanScene complaints={complaints} />
          </Suspense>
        </div>

        {/* Metrics Overlay with Animated Counters */}
        <div style={{ position: 'relative', zIndex: 1, padding: 'var(--sp-6)', background: 'linear-gradient(to right, var(--bg-surface) 55%, transparent)' }}>
          <div className="label" style={{ marginBottom: 'var(--sp-4)' }}>Current Apartment Status</div>
          <div style={{ display: 'flex', gap: 'var(--sp-8)', flexWrap: 'wrap' }}>
            <div>
              <div style={{ fontSize: 'var(--text-2xl)', fontWeight: 600, letterSpacing: 'var(--tracking-tight)', color: 'var(--text-primary)' }}>
                <AnimatedCounter value={active.length} />
              </div>
              <div className="meta">Active Requests</div>
            </div>
            <div>
              <div style={{ fontSize: 'var(--text-2xl)', fontWeight: 600, letterSpacing: 'var(--tracking-tight)', color: 'var(--status-open)' }}>
                <AnimatedCounter value={open.length} />
              </div>
              <div className="meta">Open</div>
            </div>
            <div>
              <div style={{ fontSize: 'var(--text-2xl)', fontWeight: 600, letterSpacing: 'var(--tracking-tight)', color: 'var(--status-progress)' }}>
                <AnimatedCounter value={inProgress.length} />
              </div>
              <div className="meta">In Progress</div>
            </div>
            <div>
              <div style={{ fontSize: 'var(--text-2xl)', fontWeight: 600, letterSpacing: 'var(--tracking-tight)', color: 'var(--status-resolved)' }}>
                <AnimatedCounter value={resolved.length} />
              </div>
              <div className="meta">Resolved</div>
            </div>
            {overdue.length > 0 && (
              <div>
                <div style={{ fontSize: 'var(--text-2xl)', fontWeight: 600, letterSpacing: 'var(--tracking-tight)', color: 'var(--overdue)' }}>
                  <AnimatedCounter value={overdue.length} />
                </div>
                <div className="meta">Overdue Attention</div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 'var(--sp-6)', alignItems: 'start' }}>
        {/* Recent Activity */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--sp-4)' }}>
            <h2 className="section-title">My Recent Requests</h2>
            <Link to="/complaints" className="btn btn--ghost btn--sm">View all</Link>
          </div>

          {recent.length === 0 ? (
            <div className="panel empty-state">
              <div className="empty-state__title">Nothing needs your attention yet.</div>
              <div className="empty-state__body">Your submitted maintenance requests will appear here.</div>
              <Link to="/complaints/new" className="btn btn--primary btn--sm" style={{ marginTop: '8px' }}>Report an issue</Link>
            </div>
          ) : (
            <div className="panel interactive-card">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Category</th>
                    <th>Status</th>
                    <th>Priority</th>
                    <th>Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map(c => (
                    <tr key={c.id} className={c.overdue ? '--overdue' : ''}>
                      <td data-label="ID">
                        <Link to={`/complaints/${c.id}`} style={{ color: 'var(--accent)', fontWeight: 600, fontFamily: 'monospace', fontSize: '13px' }}>
                          {c.id}
                        </Link>
                      </td>
                      <td data-label="Category">{c.category}</td>
                      <td data-label="Status"><span className={statusClass(c.status)}>{statusLabel(c.status)}</span></td>
                      <td data-label="Priority"><span className={priorityClass(c.priority)}>{c.priority}</span></td>
                      <td data-label="Updated" style={{ color: 'var(--text-muted)', fontSize: '13px' }}>
                        {formatRelative(c.updatedAt)}
                        {c.overdue && <div className="overdue-tag" style={{ marginTop: '3px', display: 'inline-flex' }}>{formatOverdueDays(c.overdueDays)}</div>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Important Society Notices */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--sp-4)' }}>
            <h2 className="section-title">Society Notices</h2>
            <Link to="/notices" className="btn btn--ghost btn--sm">View all</Link>
          </div>

          {importantNotices.length === 0 ? (
            <div className="panel interactive-card" style={{ padding: 'var(--sp-5)' }}>
              <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>No important notices at this time.</div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-3)' }}>
              {importantNotices.slice(0, 3).map(n => (
                <div key={n.id} className="notice-card notice-card--important interactive-card">
                  <div className="notice-card__header">
                    <div style={{ flex: 1 }}>
                      <div className="label label--accent" style={{ marginBottom: '4px' }}>Important</div>
                      <div className="notice-card__title">{n.title}</div>
                    </div>
                  </div>
                  <div className="notice-card__content">{n.content}</div>
                  <div className="notice-card__meta" style={{ marginTop: '10px' }}>{formatDateShort(n.createdAt)}</div>
                </div>
              ))}
              <Link to="/notices" className="btn btn--secondary btn--sm" style={{ alignSelf: 'flex-start' }}>All notices</Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function formatDateShort(dateStr) {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}
