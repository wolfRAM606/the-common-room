import { Suspense, lazy, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getDashboard } from '../../services/admin';
import { formatDate, formatRelative, statusLabel } from '../../utils/helpers';
import AnimatedCounter from '../../components/common/AnimatedCounter';
import TiltCard from '../../components/common/TiltCard';
import SocietyHealthScore from '../../components/common/SocietyHealthScore';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

// Lazy-loaded 3D Infographics
const StatusPillars3D = lazy(() => import('../../components/three/StatusPillars3D'));
const CategoryVolume3D = lazy(() => import('../../components/three/CategoryVolume3D'));
const OperationsCanvas3D = lazy(() => import('../../components/three/OperationsCanvas3D'));
const SocietyInspector3D = lazy(() => import('../../components/three/SocietyInspector3D'));

const STATUS_COLORS = { Open: '#c0956e', 'In Progress': '#4a7fc1', Resolved: '#4a8c65' };

export default function AdminOperations() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('3d'); // '3d' or '2d'
  const [selectedFloor, setSelectedFloor] = useState(null);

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
      {/* Header with Mode Toggle */}
      <div className="page-header">
        <div className="page-header__left">
          <div className="page-header__eyebrow">
            <span className="pulse-indicator" style={{ marginRight: '6px' }} />
            Live Operations Control
          </div>
          <h1 className="page-title">Operations Command Center</h1>
        </div>

        <div className="page-header__actions">
          {/* 3D Infographics vs 2D Mode Toggle */}
          <div style={{ display: 'flex', background: 'var(--bg-raised)', padding: '3px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
            <button
              className={`btn btn--sm ${viewMode === '3d' ? 'btn--primary' : 'btn--ghost'}`}
              onClick={() => setViewMode('3d')}
            >
              3D Infographics
            </button>
            <button
              className={`btn btn--sm ${viewMode === '2d' ? 'btn--primary' : 'btn--ghost'}`}
              onClick={() => setViewMode('2d')}
            >
              2D Charts
            </button>
          </div>

          <Link to="/admin/complaints" className="btn btn--secondary btn--sm">All complaints</Link>
          <Link to="/admin/complaints?overdue=true" className="btn btn--primary btn--sm">
            View overdue {summary.overdue > 0 ? `(${summary.overdue})` : ''}
          </Link>
        </div>
      </div>

      {/* Gamified Society Health Score Meter */}
      <div style={{ marginBottom: 'var(--sp-6)' }}>
        <SocietyHealthScore
          total={summary.total}
          open={summary.open}
          inProgress={summary.inProgress}
          resolved={summary.resolved}
          overdue={summary.overdue}
        />
      </div>

      {/* Metrics Row with Tilt Cards & Animated Counters */}
      <div className="metrics-row" style={{ marginBottom: 'var(--sp-6)' }}>
        <TiltCard style={{ padding: 'var(--sp-5)' }}>
          <div className="metric-tile__label">Total Complaints</div>
          <div className="metric-tile__value"><AnimatedCounter value={summary.total} /></div>
          <div className="metric-tile__sub">All lifetime requests</div>
        </TiltCard>

        <TiltCard style={{ padding: 'var(--sp-5)' }}>
          <div className="metric-tile__label">Open Queue</div>
          <div className="metric-tile__value" style={{ color: 'var(--status-open)' }}>
            <AnimatedCounter value={summary.open} />
          </div>
          <div className="metric-tile__sub">Awaiting triage</div>
        </TiltCard>

        <TiltCard style={{ padding: 'var(--sp-5)' }}>
          <div className="metric-tile__label">In Progress</div>
          <div className="metric-tile__value" style={{ color: 'var(--status-progress)' }}>
            <AnimatedCounter value={summary.inProgress} />
          </div>
          <div className="metric-tile__sub">Active work orders</div>
        </TiltCard>

        <TiltCard style={{ padding: 'var(--sp-5)' }}>
          <div className="metric-tile__label">Resolved</div>
          <div className="metric-tile__value" style={{ color: 'var(--status-resolved)' }}>
            <AnimatedCounter value={summary.resolved} />
          </div>
          <div className="metric-tile__sub">Completed & verified</div>
        </TiltCard>

        <TiltCard style={{ padding: 'var(--sp-5)' }}>
          <div className="metric-tile__label">Overdue Items</div>
          <div className="metric-tile__value" style={{ color: summary.overdue > 0 ? 'var(--overdue)' : 'var(--text-muted)' }}>
            <AnimatedCounter value={summary.overdue} />
          </div>
          <div className="metric-tile__sub">{summary.highPriorityOverdue > 0 ? `${summary.highPriorityOverdue} high priority` : 'None pending'}</div>
        </TiltCard>
      </div>

      {/* ─── Main Infographics View (Direct 3D Translations vs 2D Charts) ───── */}
      {viewMode === '3d' ? (
        <>
          {/* Row 1: Direct 3D Translations of Status Distribution and Category Volume */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--sp-6)', marginBottom: 'var(--sp-6)' }}>
            {/* 3D Status Distribution Monoliths */}
            <TiltCard style={{ padding: '0', overflow: 'hidden' }}>
              <div className="panel-header" style={{ borderBottom: '1px solid var(--border)', padding: 'var(--sp-4) var(--sp-5)' }}>
                <div>
                  <span className="section-title">Status Distribution (3D Monoliths)</span>
                  <div className="meta">Proportional column heights for Open, In Progress, and Resolved</div>
                </div>
              </div>
              <div style={{ height: '280px', position: 'relative' }}>
                <Suspense fallback={<div className="page-loading"><div className="spinner" /></div>}>
                  <StatusPillars3D
                    open={summary.open}
                    inProgress={summary.inProgress}
                    resolved={summary.resolved}
                  />
                </Suspense>
              </div>
            </TiltCard>

            {/* 3D Category Volume Skyline */}
            <TiltCard style={{ padding: '0', overflow: 'hidden' }}>
              <div className="panel-header" style={{ borderBottom: '1px solid var(--border)', padding: 'var(--sp-4) var(--sp-5)' }}>
                <div>
                  <span className="section-title">Volume by Category (3D Skyline)</span>
                  <div className="meta">Extruded architectural columns representing ticket load by category</div>
                </div>
              </div>
              <div style={{ height: '280px', position: 'relative' }}>
                <Suspense fallback={<div className="page-loading"><div className="spinner" /></div>}>
                  <CategoryVolume3D categoryBreakdown={categoryBreakdown} />
                </Suspense>
              </div>
            </TiltCard>
          </div>

          {/* Row 2: Interactive 3D Operations Sandbox & Campus Maintenance Map */}
          <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 'var(--sp-6)', marginBottom: 'var(--sp-6)' }}>
            {/* 3D Interactive Operations Sandbox */}
            <TiltCard style={{ padding: '0', overflow: 'hidden' }}>
              <div className="panel-header" style={{ borderBottom: '1px solid var(--border)', padding: 'var(--sp-4) var(--sp-5)' }}>
                <div>
                  <span className="section-title">Interactive 3D Operations Sandbox</span>
                  <div className="meta">Click floors to filter · Toggle Day/Twilight illumination & X-Ray wireframe mode</div>
                </div>
                {selectedFloor && (
                  <button className="btn btn--ghost btn--sm" onClick={() => setSelectedFloor(null)}>
                    Clear Floor {selectedFloor}
                  </button>
                )}
              </div>
              <div style={{ height: '360px', position: 'relative' }}>
                <Suspense fallback={<div className="page-loading"><div className="spinner" /></div>}>
                  <OperationsCanvas3D
                    complaints={recentActivity.map(h => h.complaint) || []}
                    onSelectFloor={setSelectedFloor}
                  />
                </Suspense>
              </div>
            </TiltCard>

            {/* 3D Campus Inspector */}
            <TiltCard style={{ padding: '0', overflow: 'hidden' }}>
              <div className="panel-header" style={{ borderBottom: '1px solid var(--border)', padding: 'var(--sp-4) var(--sp-5)' }}>
                <div>
                  <span className="section-title">Campus Maintenance Map</span>
                  <div className="meta">Live zones: Lift core, Water tank, Electrical bay</div>
                </div>
              </div>
              <div style={{ height: '360px', position: 'relative' }}>
                <Suspense fallback={<div className="page-loading"><div className="spinner" /></div>}>
                  <SocietyInspector3D complaints={recentActivity.map(h => h.complaint) || []} />
                </Suspense>
              </div>
            </TiltCard>
          </div>
        </>
      ) : (
        /* Standard 2D Charts */
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--sp-6)', marginBottom: 'var(--sp-6)' }}>
          <TiltCard style={{ padding: 'var(--sp-5)' }}>
            <div className="section-title" style={{ marginBottom: 'var(--sp-4)' }}>Status Distribution</div>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={statusChartData} barSize={34}>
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
          </TiltCard>

          <TiltCard style={{ padding: 'var(--sp-5)' }}>
            <div className="section-title" style={{ marginBottom: 'var(--sp-4)' }}>Volume by Category</div>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={categoryBreakdown.slice(0, 6)} layout="vertical" barSize={16}>
                <XAxis type="number" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="category" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} width={100} />
                <Tooltip contentStyle={{ background: 'var(--bg-nav)', border: '1px solid var(--border-dark)', borderRadius: '4px', color: 'var(--text-on-dark)', fontSize: '13px' }} />
                <Bar dataKey="count" fill="var(--accent)" radius={[0, 2, 2, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </TiltCard>
        </div>
      )}

      {/* Overdue Alert Banner */}
      {summary.overdue > 0 && (
        <TiltCard
          style={{
            position: 'relative',
            borderRadius: 'var(--radius-md)',
            overflow: 'hidden',
            marginBottom: 'var(--sp-6)',
            border: '1px solid var(--overdue-border)',
            background: 'var(--overdue-bg)',
            padding: 'var(--sp-5)',
          }}
        >
          <div className="label label--overdue" style={{ marginBottom: 'var(--sp-2)' }}>
            <span className="pulse-indicator" style={{ background: 'var(--overdue)', marginRight: '6px' }} />
            Overdue tickets requiring operational intervention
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
            Review overdue queue
          </Link>
        </TiltCard>
      )}

      {/* Insights & Recent Activity */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--sp-6)' }}>
        {/* Operational Insights */}
        <TiltCard style={{ padding: 'var(--sp-5)' }}>
          <div className="section-title" style={{ marginBottom: 'var(--sp-4)' }}>Operational Intelligence</div>
          {insights.length === 0 && recurringIssues.length === 0 ? (
            <div className="empty-state__body">No significant anomalies detected at this time.</div>
          ) : (
            <div className="insight-list">
              {insights.map((ins, i) => (
                <div key={i} className={`insight-item${ins.includes('exceeded') ? ' insight-item--alert' : ''}`}>{ins}</div>
              ))}
              {recurringIssues.map((r, i) => (
                <div key={i} className="insight-item insight-item--alert">
                  Recurring Pattern: <strong>{r.category}</strong>: {r.count} complaints raised in {r.period}
                </div>
              ))}
            </div>
          )}
        </TiltCard>

        {/* Audit Activity */}
        <TiltCard style={{ padding: 'var(--sp-5)' }}>
          <div className="section-title" style={{ marginBottom: 'var(--sp-4)' }}>Recent Audit Activity</div>
          {recentActivity.length === 0 ? (
            <div className="empty-state__body">No recent audit events.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-3)' }}>
              {recentActivity.slice(0, 5).map((h) => (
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
          )}
        </TiltCard>
      </div>
    </div>
  );
}
