import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { listComplaints } from '../../services/complaints';
import { statusClass, statusLabel, priorityClass, formatDate, formatOverdueDays, CATEGORIES } from '../../utils/helpers';

export default function MyComplaints() {
  const [data, setData] = useState({ complaints: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ status: '', category: '' });

  useEffect(() => {
    setLoading(true);
    listComplaints({ ...filters, limit: 50 })
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [filters]);

  const complaints = data.complaints || [];

  return (
    <div>
      <div className="page-header">
        <div className="page-header__left">
          <div className="page-header__eyebrow">Resident</div>
          <h1 className="page-title">My Complaints</h1>
        </div>
        <div className="page-header__actions">
          <Link to="/complaints/new" className="btn btn--primary">Report an issue</Link>
        </div>
      </div>

      {/* Filters */}
      <div className="filter-bar" style={{ marginBottom: 'var(--sp-5)' }}>
        <select
          id="filter-status"
          className="form-select"
          style={{ width: 'auto', minWidth: '140px' }}
          value={filters.status}
          onChange={e => setFilters({ ...filters, status: e.target.value })}
          aria-label="Filter by status"
        >
          <option value="">All statuses</option>
          <option value="OPEN">Open</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="RESOLVED">Resolved</option>
        </select>

        <select
          id="filter-category"
          className="form-select"
          style={{ width: 'auto', minWidth: '160px' }}
          value={filters.category}
          onChange={e => setFilters({ ...filters, category: e.target.value })}
          aria-label="Filter by category"
        >
          <option value="">All categories</option>
          {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>

        {(filters.status || filters.category) && (
          <button className="btn btn--ghost btn--sm" onClick={() => setFilters({ status: '', category: '' })}>
            Clear filters
          </button>
        )}

        <div className="meta" style={{ marginLeft: 'auto' }}>
          {data.total} complaint{data.total !== 1 ? 's' : ''}
        </div>
      </div>

      {loading ? (
        <div className="page-loading"><div className="spinner" /><span>Loading complaints...</span></div>
      ) : complaints.length === 0 ? (
        <div className="panel empty-state">
          <div className="empty-state__title">No complaints found.</div>
          <div className="empty-state__body">
            {filters.status || filters.category
              ? 'No complaints match the selected filters.'
              : 'Your submitted maintenance requests will appear here.'}
          </div>
          {!filters.status && !filters.category && (
            <Link to="/complaints/new" className="btn btn--primary btn--sm" style={{ marginTop: '8px' }}>Report an issue</Link>
          )}
        </div>
      ) : (
        <div className="panel">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Category</th>
                <th>Description</th>
                <th>Status</th>
                <th>Priority</th>
                <th>Filed</th>
              </tr>
            </thead>
            <tbody>
              {complaints.map(c => (
                <tr key={c.id} className={c.overdue ? '--overdue' : ''}>
                  <td data-label="ID">
                    <Link to={`/complaints/${c.id}`} style={{ color: 'var(--accent)', fontWeight: 600, fontFamily: 'monospace', fontSize: '13px' }}>
                      {c.id}
                    </Link>
                  </td>
                  <td data-label="Category" style={{ fontWeight: 500 }}>{c.category}</td>
                  <td data-label="Description" style={{ color: 'var(--text-secondary)', maxWidth: '260px' }}>
                    <span style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {c.description}
                    </span>
                  </td>
                  <td data-label="Status"><span className={statusClass(c.status)}>{statusLabel(c.status)}</span></td>
                  <td data-label="Priority"><span className={priorityClass(c.priority)}>{c.priority}</span></td>
                  <td data-label="Filed" style={{ color: 'var(--text-muted)', fontSize: '13px', whiteSpace: 'nowrap' }}>
                    {formatDate(c.createdAt)}
                    {c.overdue && <div className="overdue-tag" style={{ marginTop: '3px' }}>{formatOverdueDays(c.overdueDays)}</div>}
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
