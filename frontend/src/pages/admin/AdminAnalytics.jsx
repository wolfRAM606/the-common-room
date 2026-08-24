import { useState, useEffect } from 'react';
import { getAnalytics } from '../../services/admin';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, CartesianGrid } from 'recharts';

export default function AdminAnalytics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getAnalytics()
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="page-loading"><div className="spinner spinner--lg" /></div>;
  if (!data) return <div className="panel empty-state"><div className="empty-state__title">Analytics unavailable.</div></div>;

  const { avgResolutionTime, monthlyData } = data;

  const formattedMonthly = monthlyData.map(d => ({
    ...d,
    month: new Date(d.month + '-01').toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }),
  }));

  return (
    <div>
      <div className="page-header">
        <div className="page-header__left">
          <div className="page-header__eyebrow">Admin</div>
          <h1 className="page-title">Analytics</h1>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)' }}>
        {/* Resolution time by category */}
        <div className="panel">
          <div className="panel-header">
            <span className="section-title">Average resolution time by category</span>
            <span className="meta">Days from filing to resolution</span>
          </div>
          <div className="panel-body">
            {avgResolutionTime.length === 0 ? (
              <div className="meta">No resolved complaints yet — data will appear here as complaints are resolved.</div>
            ) : (
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={avgResolutionTime} layout="vertical" barSize={18} margin={{ left: 90 }}>
                  <XAxis type="number" tick={{ fontSize: 12, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="category" tick={{ fontSize: 12, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} width={90} />
                  <Tooltip
                    contentStyle={{ background: 'var(--bg-nav)', border: '1px solid var(--border-dark)', borderRadius: '4px', color: 'var(--text-on-dark)', fontSize: '13px' }}
                    formatter={(v) => [`${v} days`, 'Avg. resolution']}
                  />
                  <Bar dataKey="avgDays" fill="#b5503a" radius={[0, 2, 2, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Monthly trend */}
        <div className="panel">
          <div className="panel-header">
            <span className="section-title">Complaint volume — last 6 months</span>
          </div>
          <div className="panel-body">
            {formattedMonthly.length === 0 ? (
              <div className="meta">No data available for the last 6 months.</div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={formattedMonthly} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 12, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ background: 'var(--bg-nav)', border: '1px solid var(--border-dark)', borderRadius: '4px', color: 'var(--text-on-dark)', fontSize: '13px' }}
                  />
                  <Line type="monotone" dataKey="total" name="Total filed" stroke="#b5503a" strokeWidth={2} dot={{ r: 3, fill: '#b5503a' }} />
                  <Line type="monotone" dataKey="resolved" name="Resolved" stroke="#4a7a55" strokeWidth={2} dot={{ r: 3, fill: '#4a7a55' }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Resolution time table */}
        {avgResolutionTime.length > 0 && (
          <div className="panel">
            <div className="panel-header"><span className="section-title">Resolution time detail</span></div>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Avg. days to resolve</th>
                  <th>Total resolved</th>
                </tr>
              </thead>
              <tbody>
                {avgResolutionTime.map(r => (
                  <tr key={r.category}>
                    <td>{r.category}</td>
                    <td style={{ fontWeight: 600, color: r.avgDays > 5 ? 'var(--overdue)' : 'var(--text-primary)' }}>{r.avgDays} days</td>
                    <td style={{ color: 'var(--text-muted)' }}>{r.count}</td>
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
