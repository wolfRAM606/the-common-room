import { Suspense, lazy, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getDashboard } from '../../services/admin';
import { formatDate, formatRelative, statusLabel } from '../../utils/helpers';
import AnimatedCounter from '../../components/common/AnimatedCounter';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const FloorPlanScene = lazy(() => import('../../components/three/FloorPlanScene'));
const SocietyInspector3D = lazy(() => import('../../components/three/SocietyInspector3D'));

const STATUS_COLORS = { Open: '#c0956e', 'In Progress': '#4a7fc1', Resolved: '#4a8c65' };
const CAT_COLOR = '#b5503a';

export default function AdminOperations() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [show3dInspector, setShow3dInspector] = useState(false);

  useEffect(() => {
    getDashboard()
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="page-loading"><div className="spinner spinner--lg" /><span>Loading operations center...</span></div>;
  if (!data) return <div className="panel empty-state"><div className="empty-state__title">Could not load dashboard.</div></div>;

  const { summary, categoryBreakdown, overdueDetails, recentActivity, recurringIssues, insights, threshold } = data;

  const statusChartData = [
    { name: 'Open', value: summary.open },
    { name: 'In Progress', value: summary.inProgress },
    { name: 'Resolved', value: summary.resolved },
  ];

  return (
    <div>
      <div className="page-header">
        <div className="page-header__left">
          <div className="page-header__eyebrow">
            <span className="pulse-indicator" style={{ marginRight: '6px' }} />
            Live Operations Control
          </div>
          <h1 className="page-title">Society Overview</h1>
        </div>
        <div className="page-header__actions">
          <button
            className={`btn btn--sm ${show3dInspector ? 'btn--primary' : 'btn--secondary'}`}
            onClick={() => setShow3dInspector(!show3dInspector)}
          >
            {show3dInspector ? 'Hide 3D Campus' : 'Inspect 3D Campus'}
          </button>
          <Link to="/admin/complaints" className="btn btn--secondary btn--sm">All complaints</Link>
          <Link to="/admin/complaints?overdue=true" className="btn btn--primary btn--sm">
            View overdue {summary.overdue > 0 ? `(${summary.overdue})` : ''}
          </Link>
        </div>
      </div>

      {/* Metrics Row with Animated Counters */}
      <div className="metrics-row" style={{ marginBottom: 'var(--sp-6)' }}>
        <MetricTile label="Total Complaints" value={<AnimatedCounter value={summary.total} />} />
        <MetricTile label="Open" value={<AnimatedCounter value={summary.open} />} variant="accent" />
        <MetricTile label="In Progress" value={<AnimatedCounter value={summary.inProgress} />} />
        <MetricTile label="Resolved" value={<AnimatedCounter value={summary.resolved} />} variant="resolved" />
        <MetricTile
          label="Overdue"
          value={<AnimatedCounter value={summary.overdue} />}
          variant={summary.overdue > 0 ? 'overdue' : undefined}
          sub={summary.highPriorityOverdue > 0 ? `${summary.highPriorityOverdue} high priority` : undefined}
        />
      </div>

      {/* Optional Interactive 3D Model Explorer Drawer */}
      {show3dInspector && (
        <div className="panel interactive-card" style={{ marginBottom: 'var(--sp-6)', overflow: 'hidden' }}>
          <div className="panel-header">
            <div>
              <span className="section-title">Interactive 3D Society Campus</span>
              <div className="meta">Rotate and inspect maintenance zones across the residential tower.</div>
            </div>
            <button className="btn btn--ghost btn--sm" onClick={() => setShow3dInspector(false)}>Close</button>
          </div>
          <div className="panel-body" style={{ padding: '0', height: '360px' }}>
            <Suspense fallback={<div className="page-loading"><div className="spinner" /></div>}>
              <SocietyInspector3D complaints={recentActivity.map(h => h.complaint) || []} />
            </Suspense>
          </div>
        </div>
      )}

      {/* Overdue Alert Banner */}
      {summary.overdue > 0 && (
        <div
          className="interactive-card"
          style={{
            position: 'relative',
            borderRadius: 'var(--radius-md)',
            overflow: 'hidden',
            marginBottom: 'var(--sp-6)',
            border: '1px solid var(--overdue-border)',
            background: 'var(--overdue-bg)',
          }}
        >
          <div style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: '40%', opacity: 0.4 }}>
            <Suspense fallback={null}>
              <FloorPlanScene complaints={[]} />
            </Suspense>
          </div>
          <div style={{ position: 'relative', zIndex: 1, padding: 'var(--sp-5)', background: 'linear-gradient(to right, var(--overdue-bg) 60%, transparent)' }}>
            <div className="label label--overdue" style={{ marginBottom: 'var(--sp-2)' }}>
              <span className="pulse-indicator" style={{ background: 'var(--overdue)', marginRight: '6px' }} />
              Overdue complaints require attention
            </div>
            <div style={{ fontSize: 'var(--text-md)', fontWeight: 600, color: 'var(--overdue)', marginBottom: 'var(--sp-1)' }}>
              {summary.overdue} complaint{summary.overdue > 1 ? 's have' : ' has'} exceeded the configured {threshold}-day threshold
            </div>
            {summary.highPriorityOverdue > 0 && (
              <div style={{ fontSize: 'var(--text-sm)', color: 'var(--overdue)', opacity: 0.85 }}>
                Including {summary.highPriorityOverdue} high-priority urgent maintenance ticket{summary.highPriorityOverdue > 1 ? 's' : ''}
              </div>
            )}
            <Link to="/admin/complaints?overdue=true&sort=priority" className="btn btn--danger btn--sm" style={{ marginTop: 'var(--sp-4)' }}>
              Review overdue tickets
            </Link>
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--sp-5)', marginBottom: 'var(--sp-5)' }}>
        {/* Status Distribution */}
        <div className="panel interactive-card">
          <div className="panel-header"><span className="section-title">Status Distribution</span></div>
          <div className="panel-body">
            <ResponsiveContainer width="100%" height={170}>
              <BarChart data={statusChartData} barSize={32}>
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: 'var(--bg-nav)', border: '1px solid var(--border-dark)', borderRadius: '4px', color: 'var(--text-on-dark)', fontSize: '13px' }} />
                <Bar dataKey="value" radius={[2, 2, 0, 0]}>
                  {statusChartData.map((entry) => (
                    <Cell key={entry.name} fill={STATUS_COLORS[entry.name] || '#888'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Breakdown */}
        <div className="panel interactive-card">
          <div className="panel-header"><span className="section-title">Volume by Category</span></div>
          <div className="panel-body">
            <ResponsiveContainer width="100%" height={170}>
              <BarChart data={categoryBreakdown.slice(0, 6)} layout="vertical" barSize={14}>
                <XAxis type="number" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="category" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} width={100} />
                <Tooltip contentStyle={{ background: 'var(--bg-nav)', border: '1px solid var(--border-dark)', borderRadius: '4px', color: 'var(--text-on-dark)', fontSize: '13px' }} />
                <Bar dataKey="count" fill="var(--accent)" radius={[0, 2, 2, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--sp-5)' }}>
        {/* Operational Insights */}
        <div className="panel interactive-card">
          <div className="panel-header"><span className="section-title">Operational Insights</span></div>
          <div className="panel-body">
            {insights.length === 0 && recurringIssues.length === 0 ? (
              <div className="empty-state__body">No significant patterns detected at this time.</div>
            ) : (
              <div className="insight-list">
                {insights.map((ins, i) => (
                  <div key={i} className={`insight-item${ins.includes('exceeded') ? ' insight-item--alert' : ''}`}>{ins}</div>
                ))}
                {recurringIssues.map((r, i) => (
                  <div key={i} className="insight-item insight-item--alert">
                    Recurring Pattern: <strong>{r.category}</strong> — {r.count} complaints raised in {r.period}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Recent Audit Activity */}
        <div className="panel interactive-card">
          <div className="panel-header"><span className="section-title">Recent Audit Activity</span></div>
          <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-3)' }}>
            {recentActivity.length === 0 ? (
              <div className="empty-state__body">No recent activity.</div>
            ) : recentActivity.slice(0, 6).map((h) => (
              <div key={h.id} style={{ display: 'flex', gap: 'var(--sp-3)', alignItems: 'flex-start', paddingBottom: 'var(--sp-3)', borderBottom: '1px solid var(--border)' }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-primary)', fontWeight: 500 }}>
                    <Link to={`/admin/complaints/${h.complaint?.id}`} style={{ color: 'var(--accent)' }}>{h.complaint?.id}</Link>
                    {' '}{h.complaint?.category}
                  </div>
                  <div className="meta">
                    {statusLabel(h.previousStatus)} → {statusLabel(h.newStatus)} by {h.actor?.name}
                  </div>
                </div>
                <div className="meta" style={{ flexShrink: 0 }}>{formatRelative(h.timestamp)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function MetricTile({ label, value, variant, sub }) {
  return (
    <div className={`metric-tile interactive-card${variant ? ` metric-tile--${variant}` : ''}`}>
      <div className="metric-tile__label">{label}</div>
      <div className="metric-tile__value">{value}</div>
      {sub && <div className="metric-tile__sub">{sub}</div>}
    </div>
  );
}
