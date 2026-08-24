import { Suspense, lazy, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getDashboard } from '../../services/admin';
import { formatDate, formatRelative, statusLabel } from '../../utils/helpers';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const FloorPlanScene = lazy(() => import('../../components/three/FloorPlanScene'));

const STATUS_COLORS = { Open: '#c0956e', 'In Progress': '#4a7fc1', Resolved: '#4a8c65' };
const CAT_COLOR = '#b5503a';

export default function AdminOperations() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getDashboard()
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="page-loading"><div className="spinner spinner--lg" /></div>;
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
          <div className="page-header__eyebrow">Admin</div>
          <h1 className="page-title">Operations</h1>
        </div>
        <div className="page-header__actions">
          <Link to="/admin/complaints" className="btn btn--secondary btn--sm">All complaints</Link>
          <Link to="/admin/complaints?overdue=true" className="btn btn--primary btn--sm">
            View overdue{summary.overdue > 0 ? ` (${summary.overdue})` : ''}
          </Link>
        </div>
      </div>

      {/* Metrics */}
      <div className="metrics-row" style={{ marginBottom: 'var(--sp-6)' }}>
        <MetricTile label="Total" value={summary.total} />
        <MetricTile label="Open" value={summary.open} variant="accent" />
        <MetricTile label="In Progress" value={summary.inProgress} />
        <MetricTile label="Resolved" value={summary.resolved} variant="resolved" />
        <MetricTile
          label="Overdue"
          value={summary.overdue}
          variant={summary.overdue > 0 ? 'overdue' : undefined}
          sub={summary.highPriorityOverdue > 0 ? `${summary.highPriorityOverdue} high priority` : undefined}
        />
      </div>

      {/* Overdue Alert + 3D Visual Row */}
      {summary.overdue > 0 && (
        <div style={{ position: 'relative', borderRadius: 'var(--radius-md)', overflow: 'hidden', marginBottom: 'var(--sp-6)', border: '1px solid var(--overdue-border)', background: 'var(--overdue-bg)' }}>
          <div style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: '40%', opacity: 0.4 }}>
            <Suspense fallback={null}>
              <FloorPlanScene complaints={[]} />
            </Suspense>
          </div>
          <div style={{ position: 'relative', zIndex: 1, padding: 'var(--sp-5)', background: 'linear-gradient(to right, var(--overdue-bg) 60%, transparent)' }}>
            <div className="label label--overdue" style={{ marginBottom: 'var(--sp-2)' }}>Overdue complaints require attention</div>
            <div style={{ fontSize: 'var(--text-md)', fontWeight: 600, color: 'var(--overdue)', marginBottom: 'var(--sp-1)' }}>
              {summary.overdue} complaint{summary.overdue > 1 ? 's' : ''} past the {threshold}-day threshold
            </div>
            {summary.highPriorityOverdue > 0 && (
              <div style={{ fontSize: 'var(--text-sm)', color: 'var(--overdue)', opacity: 0.8 }}>
                Including {summary.highPriorityOverdue} high-priority item{summary.highPriorityOverdue > 1 ? 's' : ''}
              </div>
            )}
            <Link to="/admin/complaints?overdue=true&sort=operational" className="btn btn--danger btn--sm" style={{ marginTop: 'var(--sp-4)' }}>
              Review overdue complaints
            </Link>
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--sp-5)', marginBottom: 'var(--sp-5)' }}>
        {/* Status Chart */}
        <div className="panel">
          <div className="panel-header"><span className="section-title">Status distribution</span></div>
          <div className="panel-body">
            <ResponsiveContainer width="100%" height={160}>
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
        <div className="panel">
          <div className="panel-header"><span className="section-title">By category</span></div>
          <div className="panel-body">
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={categoryBreakdown.slice(0, 6)} layout="vertical" barSize={14}>
                <XAxis type="number" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="category" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} width={100} />
                <Tooltip contentStyle={{ background: 'var(--bg-nav)', border: '1px solid var(--border-dark)', borderRadius: '4px', color: 'var(--text-on-dark)', fontSize: '13px' }} />
                <Bar dataKey="count" fill={CAT_COLOR} radius={[0, 2, 2, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--sp-5)' }}>
        {/* Insights */}
        <div className="panel">
          <div className="panel-header"><span className="section-title">Operational insights</span></div>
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
                    Recurring: <strong>{r.category}</strong> — {r.count} complaints in {r.period}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="panel">
          <div className="panel-header"><span className="section-title">Recent activity</span></div>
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
    <div className={`metric-tile${variant ? ` metric-tile--${variant}` : ''}`}>
      <div className="metric-tile__label">{label}</div>
      <div className="metric-tile__value">{value}</div>
      {sub && <div className="metric-tile__sub">{sub}</div>}
    </div>
  );
}
