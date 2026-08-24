import { useState, useEffect, Suspense, lazy } from 'react';
import { getAnalytics, getDashboard } from '../../services/admin';
import AnimatedCounter from '../../components/common/AnimatedCounter';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, CartesianGrid } from 'recharts';

const ResolutionPillars3D = lazy(() => import('../../components/three/ResolutionPillars3D'));
const SocietyInspector3D = lazy(() => import('../../components/three/SocietyInspector3D'));

export default function AdminAnalytics() {
  const [data, setData] = useState(null);
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('3d'); // '3d' or 'charts'
  const [selectedZone, setSelectedZone] = useState(null);

  useEffect(() => {
    Promise.all([getAnalytics(), getDashboard()])
      .then(([analyticsRes, dashRes]) => {
        setData(analyticsRes);
        setDashboardData(dashRes);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="page-loading"><div className="spinner spinner--lg" /><span>Loading analytics...</span></div>;
  if (!data) return <div className="panel empty-state"><div className="empty-state__title">Analytics unavailable.</div></div>;

  const { avgResolutionTime, monthlyData } = data;

  const formattedMonthly = monthlyData.map(d => ({
    ...d,
    month: new Date(d.month + '-01').toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }),
  }));

  // Best & slowest categories
  const sortedCategories = [...avgResolutionTime].sort((a, b) => a.avgDays - b.avgDays);
  const fastest = sortedCategories[0];
  const slowest = sortedCategories[sortedCategories.length - 1];

  const overallAvgDays = avgResolutionTime.length > 0
    ? Math.round((avgResolutionTime.reduce((acc, c) => acc + c.avgDays * c.count, 0) / avgResolutionTime.reduce((acc, c) => acc + c.count, 0)) * 10) / 10
    : 0;

  return (
    <div>
      <div className="page-header">
        <div className="page-header__left">
          <div className="page-header__eyebrow">Admin Intelligence</div>
          <h1 className="page-title">Analytics & Insights</h1>
        </div>

        {/* View Mode Toggle */}
        <div className="page-header__actions">
          <div style={{ display: 'flex', background: 'var(--bg-raised)', padding: '3px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
            <button
              className={`btn btn--sm ${viewMode === '3d' ? 'btn--primary' : 'btn--ghost'}`}
              onClick={() => setViewMode('3d')}
            >
              3D Infographic
            </button>
            <button
              className={`btn btn--sm ${viewMode === 'charts' ? 'btn--primary' : 'btn--ghost'}`}
              onClick={() => setViewMode('charts')}
            >
              2D Standard Charts
            </button>
          </div>
        </div>
      </div>

      {/* KPI Highlight Cards with Animated Counters */}
      <div className="metrics-row" style={{ marginBottom: 'var(--sp-6)' }}>
        <div className="metric-tile interactive-card">
          <div className="metric-tile__label">Avg Turnaround</div>
          <div className="metric-tile__value" style={{ color: 'var(--accent)' }}>
            <AnimatedCounter value={overallAvgDays} suffix=" days" />
          </div>
          <div className="metric-tile__sub">Across all resolved categories</div>
        </div>

        {fastest && (
          <div className="metric-tile interactive-card">
            <div className="metric-tile__label">Fastest Turnaround</div>
            <div className="metric-tile__value" style={{ color: 'var(--status-resolved)' }}>
              <AnimatedCounter value={fastest.avgDays} suffix="d" />
            </div>
            <div className="metric-tile__sub">{fastest.category}</div>
          </div>
        )}

        {slowest && (
          <div className="metric-tile interactive-card">
            <div className="metric-tile__label">Highest Latency</div>
            <div className="metric-tile__value" style={{ color: 'var(--priority-high)' }}>
              <AnimatedCounter value={slowest.avgDays} suffix="d" />
            </div>
            <div className="metric-tile__sub">{slowest.category}</div>
          </div>
        )}

        <div className="metric-tile interactive-card">
          <div className="metric-tile__label">Resolved Records</div>
          <div className="metric-tile__value">
            <AnimatedCounter value={avgResolutionTime.reduce((a, b) => a + b.count, 0)} />
          </div>
          <div className="metric-tile__sub">Audited lifecycle resolutions</div>
        </div>
      </div>

      {/* 3D Infographics Section */}
      {viewMode === '3d' ? (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--sp-6)', marginBottom: 'var(--sp-6)' }}>
          {/* 3D Resolution Pillars */}
          <div className="panel interactive-card">
            <div className="panel-header">
              <div>
                <span className="section-title">3D Category Speed Pillars</span>
                <div className="meta" style={{ marginTop: '2px' }}>Pillar height = Avg resolution days. Hover to inspect category speed.</div>
              </div>
            </div>
            <div className="panel-body" style={{ padding: '0', overflow: 'hidden' }}>
              <Suspense fallback={<div className="page-loading"><div className="spinner" /></div>}>
                <ResolutionPillars3D data={avgResolutionTime} />
              </Suspense>
            </div>
          </div>

          {/* 3D Campus Inspector */}
          <div className="panel interactive-card">
            <div className="panel-header">
              <div>
                <span className="section-title">3D Society Zone Model</span>
                <div className="meta" style={{ marginTop: '2px' }}>Interactive maintenance zones: Water tank, Lift core, Power room, Parking.</div>
              </div>
            </div>
            <div className="panel-body" style={{ padding: '0', overflow: 'hidden' }}>
              <Suspense fallback={<div className="page-loading"><div className="spinner" /></div>}>
                <SocietyInspector3D
                  activeZone={selectedZone}
                  onSelectZone={setSelectedZone}
                  complaints={dashboardData?.recentActivity?.map(h => h.complaint) || []}
                />
              </Suspense>
            </div>
          </div>
        </div>
      ) : (
        /* Standard 2D Charts */
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--sp-6)', marginBottom: 'var(--sp-6)' }}>
          <div className="panel interactive-card">
            <div className="panel-header">
              <span className="section-title">Average Resolution Time by Category</span>
              <span className="meta">Days from filing to resolution</span>
            </div>
            <div className="panel-body">
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={avgResolutionTime} layout="vertical" barSize={18} margin={{ left: 90 }}>
                  <XAxis type="number" tick={{ fontSize: 12, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="category" tick={{ fontSize: 12, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} width={90} />
                  <Tooltip
                    contentStyle={{ background: 'var(--bg-nav)', border: '1px solid var(--border-dark)', borderRadius: '4px', color: 'var(--text-on-dark)', fontSize: '13px' }}
                    formatter={(v) => [`${v} days`, 'Avg. resolution']}
                  />
                  <Bar dataKey="avgDays" fill="var(--accent)" radius={[0, 2, 2, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="panel interactive-card">
            <div className="panel-header">
              <span className="section-title">Complaint Volume (Last 6 Months)</span>
            </div>
            <div className="panel-body">
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={formattedMonthly} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 12, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ background: 'var(--bg-nav)', border: '1px solid var(--border-dark)', borderRadius: '4px', color: 'var(--text-on-dark)', fontSize: '13px' }}
                  />
                  <Line type="monotone" dataKey="total" name="Total filed" stroke="var(--accent)" strokeWidth={2} dot={{ r: 3, fill: 'var(--accent)' }} />
                  <Line type="monotone" dataKey="resolved" name="Resolved" stroke="var(--status-resolved)" strokeWidth={2} dot={{ r: 3, fill: 'var(--status-resolved)' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Resolution Details Table */}
      {avgResolutionTime.length > 0 && (
        <div className="panel interactive-card">
          <div className="panel-header">
            <span className="section-title">Category Benchmark Breakdown</span>
            <span className="meta">Performance ratings</span>
          </div>
          <table className="data-table">
            <thead>
              <tr>
                <th>Category</th>
                <th>Avg. Turnaround</th>
                <th>Resolved Cases</th>
                <th>Efficiency Rating</th>
              </tr>
            </thead>
            <tbody>
              {avgResolutionTime.map(r => (
                <tr key={r.category}>
                  <td style={{ fontWeight: 500 }}>{r.category}</td>
                  <td style={{ fontWeight: 600, color: r.avgDays > 5 ? 'var(--overdue)' : 'var(--text-primary)' }}>
                    {r.avgDays} days
                  </td>
                  <td style={{ color: 'var(--text-muted)' }}>{r.count} complaints</td>
                  <td>
                    <span className={`status-pill ${r.avgDays <= 2 ? 'status-pill--resolved' : r.avgDays <= 4 ? 'status-pill--open' : 'status-pill--in-progress'}`}>
                      {r.avgDays <= 2 ? 'High Speed' : r.avgDays <= 4 ? 'Standard' : 'Action Needed'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
