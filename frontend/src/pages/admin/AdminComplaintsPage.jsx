import { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { listComplaints } from '../../services/complaints';
import { statusClass, statusLabel, priorityClass, formatDate, formatOverdueDays, CATEGORIES } from '../../utils/helpers';

export default function AdminComplaintsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [data, setData] = useState({ complaints: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [searchTimer, setSearchTimer] = useState(null);

  const filters = {
    status: searchParams.get('status') || '',
    category: searchParams.get('category') || '',
    priority: searchParams.get('priority') || '',
    overdue: searchParams.get('overdue') || '',
    sort: searchParams.get('sort') || 'newest',
    search: searchParams.get('search') || '',
  };

  const setFilter = (key, value) => {
    const p = new URLSearchParams(searchParams);
    if (value) p.set(key, value); else p.delete(key);
    setSearchParams(p);
  };

  // Debounced search
  function handleSearch(val) {
    setSearch(val);
    if (searchTimer) clearTimeout(searchTimer);
    setSearchTimer(setTimeout(() => setFilter('search', val), 350));
  }

  useEffect(() => {
    setLoading(true);
    listComplaints({ ...filters, limit: 100 })
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [searchParams.toString()]);

  const complaints = data.complaints || [];
  const hasFilters = Object.values(filters).some(v => v && v !== 'newest');

  return (
    <div>
      <div className="page-header">
        <div className="page-header__left">
          <div className="page-header__eyebrow">Admin</div>
          <h1 className="page-title">Complaints</h1>
        </div>
        <div className="page-header__actions">
          {hasFilters && (
            <button className="btn btn--ghost btn--sm" onClick={() => setSearchParams({})}>Clear all filters</button>
          )}
          <div className="meta">{data.total} total</div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="filter-bar" style={{ marginBottom: 'var(--sp-5)' }}>
        <div className="filter-bar__search">
          <input
            id="complaint-search"
            type="search"
            className="search-input"
            placeholder="Search by ID, resident, apartment, or description..."
            value={search || filters.search}
            onChange={e => handleSearch(e.target.value)}
            aria-label="Search complaints"
          />
        </div>

        <select id="filter-status" className="form-select" style={{ width: 'auto', minWidth: '130px' }} value={filters.status} onChange={e => setFilter('status', e.target.value)} aria-label="Filter by status">
          <option value="">All statuses</option>
          <option value="OPEN">Open</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="RESOLVED">Resolved</option>
        </select>

        <select id="filter-priority" className="form-select" style={{ width: 'auto', minWidth: '130px' }} value={filters.priority} onChange={e => setFilter('priority', e.target.value)} aria-label="Filter by priority">
          <option value="">All priorities</option>
          <option value="HIGH">High</option>
          <option value="MEDIUM">Medium</option>
          <option value="LOW">Low</option>
        </select>

        <select id="filter-category" className="form-select" style={{ width: 'auto', minWidth: '150px' }} value={filters.category} onChange={e => setFilter('category', e.target.value)} aria-label="Filter by category">
          <option value="">All categories</option>
          {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>

        <select id="filter-overdue" className="form-select" style={{ width: 'auto', minWidth: '120px' }} value={filters.overdue} onChange={e => setFilter('overdue', e.target.value)} aria-label="Filter overdue">
          <option value="">All</option>
          <option value="true">Overdue only</option>
        </select>

        <select id="sort-order" className="form-select" style={{ width: 'auto', minWidth: '150px' }} value={filters.sort} onChange={e => setFilter('sort', e.target.value)} aria-label="Sort order">
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="updated">Recently updated</option>
          <option value="priority">Highest priority</option>
        </select>
      </div>

      {loading ? (
        <div className="page-loading"><div className="spinner" /><span>Loading complaints...</span></div>
      ) : complaints.length === 0 ? (
        <div className="panel empty-state">
          <div className="empty-state__title">{hasFilters ? 'No complaints match the selected filters.' : 'Operations are currently on schedule.'}</div>
          <div className="empty-state__body">{hasFilters ? 'Try adjusting your filters.' : 'No complaints have been filed yet.'}</div>
        </div>
      ) : (
        <div className="panel">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Category</th>
                <th>Apartment</th>
                <th>Resident</th>
                <th>Status</th>
                <th>Priority</th>
                <th>Age</th>
                <th>Last updated</th>
              </tr>
            </thead>
            <tbody>
              {complaints.map(c => (
                <tr key={c.id} className={c.overdue ? '--overdue' : ''}>
                  <td data-label="ID">
                    <Link to={`/admin/complaints/${c.id}`} style={{ color: 'var(--accent)', fontWeight: 600, fontFamily: 'monospace', fontSize: '13px' }}>
                      {c.id}
                    </Link>
                  </td>
                  <td data-label="Category" style={{ fontWeight: 500 }}>{c.category}</td>
                  <td data-label="Apartment" style={{ fontWeight: 600 }}>{c.resident?.apartmentNumber || '--'}</td>
                  <td data-label="Resident" style={{ color: 'var(--text-secondary)' }}>{c.resident?.name}</td>
                  <td data-label="Status"><span className={statusClass(c.status)}>{statusLabel(c.status)}</span></td>
                  <td data-label="Priority"><span className={priorityClass(c.priority)}>{c.priority}</span></td>
                  <td data-label="Age" style={{ fontSize: '13px' }}>
                    {getAge(c.createdAt)}
                    {c.overdue && <div className="overdue-tag" style={{ marginTop: '3px' }}>{formatOverdueDays(c.overdueDays)}</div>}
                  </td>
                  <td data-label="Updated" style={{ color: 'var(--text-muted)', fontSize: '13px', whiteSpace: 'nowrap' }}>
                    {formatDate(c.updatedAt)}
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

function getAge(dateStr) {
  const days = Math.floor((Date.now() - new Date(dateStr)) / (1000 * 60 * 60 * 24));
  if (days === 0) return 'Today';
  if (days === 1) return '1 day';
  return `${days} days`;
}
