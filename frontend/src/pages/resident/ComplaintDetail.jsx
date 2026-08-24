import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getComplaint } from '../../services/complaints';
import { statusClass, statusLabel, priorityClass, formatDate, formatOverdueDays } from '../../utils/helpers';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';

export default function ComplaintDetail() {
  const { id } = useParams();
  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(true);
  const [imageOpen, setImageOpen] = useState(false);

  useEffect(() => {
    getComplaint(id)
      .then(setComplaint)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="page-loading"><div className="spinner spinner--lg" /></div>;
  if (!complaint) return <div className="panel empty-state"><div className="empty-state__title">Complaint not found.</div><Link to="/complaints" className="btn btn--secondary btn--sm" style={{ marginTop: '8px' }}>Back to complaints</Link></div>;

  const photoUrl = complaint.photoUrl ? `${API_URL}${complaint.photoUrl}` : null;

  return (
    <div>
      <div className="page-header">
        <div className="page-header__left">
          <div className="page-header__eyebrow"><Link to="/complaints" style={{ color: 'var(--text-muted)' }}>My Complaints</Link> / {id}</div>
          <h1 className="page-title">{complaint.category}</h1>
        </div>
      </div>

      <div className="complaint-detail">
        {/* Main Content */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-5)' }}>

          {/* Meta row */}
          <div className="complaint-detail__meta-row">
            <span className="complaint-id">{complaint.id}</span>
            <span className={statusClass(complaint.status)}>{statusLabel(complaint.status)}</span>
            <span className={priorityClass(complaint.priority)}>{complaint.priority}</span>
            {complaint.overdue && <span className="overdue-tag">{formatOverdueDays(complaint.overdueDays)}</span>}
          </div>

          {/* Description */}
          <div className="panel">
            <div className="panel-header">
              <span className="label">Description</span>
              <span className="meta">{formatDate(complaint.createdAt)}</span>
            </div>
            <div className="panel-body" style={{ fontSize: 'var(--text-base)', lineHeight: 1.7, color: 'var(--text-secondary)' }}>
              {complaint.description}
            </div>
          </div>

          {/* Photo */}
          {photoUrl && (
            <div className="panel">
              <div className="panel-header"><span className="label">Attached photo</span></div>
              <div className="panel-body">
                <div
                  style={{ cursor: 'zoom-in', display: 'inline-block', borderRadius: 'var(--radius-md)', overflow: 'hidden', border: '1px solid var(--border)' }}
                  onClick={() => setImageOpen(true)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={e => e.key === 'Enter' && setImageOpen(true)}
                  aria-label="View full-size photo"
                >
                  <img src={photoUrl} alt="Complaint photo" style={{ width: '100%', maxWidth: '360px', height: '220px', objectFit: 'cover', display: 'block' }} />
                </div>
                <div className="meta" style={{ marginTop: '6px' }}>Click to view full size</div>
              </div>
            </div>
          )}

          {/* History Timeline */}
          <div className="panel">
            <div className="panel-header"><span className="label">Status history</span></div>
            <div className="panel-body">
              {!complaint.history || complaint.history.length === 0 ? (
                <div className="meta">No history available.</div>
              ) : (
                <div className="timeline">
                  {complaint.history.map((entry, i) => {
                    const isResolved = entry.newStatus === 'RESOLVED';
                    const isFirst = i === 0;
                    return (
                      <div key={entry.id} className="timeline-entry">
                        <div className={`timeline-dot ${isResolved ? 'timeline-dot--resolved' : isFirst ? 'timeline-dot--accent' : ''}`} />
                        <div className="timeline-timestamp">{formatDate(entry.timestamp)}</div>
                        <div className="timeline-actor">
                          {entry.actor?.name || 'System'} <span className="meta">({entry.actorRole === 'ADMIN' ? 'Admin' : 'Resident'})</span>
                        </div>
                        <div className="timeline-transition">
                          {entry.previousStatus
                            ? <>{statusLabel(entry.previousStatus)} <span style={{ color: 'var(--text-muted)' }}>→</span> {statusLabel(entry.newStatus)}</>
                            : <>Complaint filed as {statusLabel(entry.newStatus)}</>
                          }
                        </div>
                        {entry.note && <div className="timeline-note">{entry.note}</div>}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar Info */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}>
          <div className="panel">
            <div className="panel-header"><span className="label">Details</span></div>
            <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}>
              <Field label="Apartment" value={complaint.resident?.apartmentNumber || '--'} />
              <Field label="Resident" value={complaint.resident?.name || '--'} />
              <Field label="Category" value={complaint.category} />
              <Field label="Filed on" value={formatDate(complaint.createdAt)} />
              {complaint.resolvedAt && <Field label="Resolved on" value={formatDate(complaint.resolvedAt)} />}
              {complaint.overdue && (
                <div>
                  <div className="label" style={{ marginBottom: '4px' }}>Overdue status</div>
                  <span className="overdue-tag">{formatOverdueDays(complaint.overdueDays)}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Full-size image viewer */}
      {imageOpen && photoUrl && (
        <div
          className="image-viewer-overlay"
          onClick={() => setImageOpen(false)}
          role="dialog"
          aria-label="Full-size photo"
          aria-modal="true"
        >
          <img src={photoUrl} alt="Complaint photo full size" className="image-viewer-img" />
        </div>
      )}
    </div>
  );
}

function Field({ label, value }) {
  return (
    <div>
      <div className="label" style={{ marginBottom: '4px' }}>{label}</div>
      <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-primary)' }}>{value}</div>
    </div>
  );
}
