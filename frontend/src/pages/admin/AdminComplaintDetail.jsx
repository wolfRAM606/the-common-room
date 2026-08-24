import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getComplaint, updateStatus, updatePriority } from '../../services/complaints';
import { useToast } from '../../context/ToastContext';
import { statusClass, statusLabel, priorityClass, formatDate, formatOverdueDays, extractApiError } from '../../utils/helpers';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';

const TRANSITIONS = { OPEN: ['IN_PROGRESS'], IN_PROGRESS: ['RESOLVED'], RESOLVED: [] };
const STATUS_LABELS = { OPEN: 'Open', IN_PROGRESS: 'In Progress', RESOLVED: 'Resolved' };
const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH'];

export default function AdminComplaintDetail() {
  const { id } = useParams();
  const toast = useToast();
  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(true);
  const [imageOpen, setImageOpen] = useState(false);
  const [statusModal, setStatusModal] = useState(false);
  const [statusForm, setStatusForm] = useState({ status: '', note: '' });
  const [statusLoading, setStatusLoading] = useState(false);
  const [priorityLoading, setPriorityLoading] = useState(false);

  const load = () => {
    getComplaint(id)
      .then(setComplaint)
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [id]);

  async function handleStatusUpdate(e) {
    e.preventDefault();
    if (!statusForm.status) return;
    setStatusLoading(true);
    try {
      const updated = await updateStatus(id, statusForm);
      setComplaint(updated);
      setStatusModal(false);
      setStatusForm({ status: '', note: '' });
      toast('Status updated successfully.', 'success');
      // Reload to get fresh history
      load();
    } catch (err) {
      toast(extractApiError(err), 'error');
    } finally {
      setStatusLoading(false);
    }
  }

  async function handlePriorityChange(priority) {
    setPriorityLoading(true);
    try {
      const updated = await updatePriority(id, { priority });
      setComplaint(prev => ({ ...prev, priority: updated.priority }));
      toast('Priority updated.', 'success');
    } catch (err) {
      toast(extractApiError(err), 'error');
    } finally {
      setPriorityLoading(false);
    }
  }

  if (loading) return <div className="page-loading"><div className="spinner spinner--lg" /></div>;
  if (!complaint) return <div className="panel empty-state"><div className="empty-state__title">Complaint not found.</div><Link to="/admin/complaints" className="btn btn--secondary btn--sm" style={{ marginTop: '8px' }}>Back</Link></div>;

  const photoUrl = complaint.photoUrl ? `${API_URL}${complaint.photoUrl}` : null;
  const allowedTransitions = TRANSITIONS[complaint.status] || [];

  return (
    <div>
      <div className="page-header">
        <div className="page-header__left">
          <div className="page-header__eyebrow"><Link to="/admin/complaints" style={{ color: 'var(--text-muted)' }}>Complaints</Link> / {id}</div>
          <h1 className="page-title">{complaint.category}</h1>
        </div>
        <div className="page-header__actions">
          {allowedTransitions.length > 0 && (
            <button id="update-status-btn" className="btn btn--primary" onClick={() => { setStatusForm({ status: allowedTransitions[0], note: '' }); setStatusModal(true); }}>
              Update status
            </button>
          )}
        </div>
      </div>

      {/* Meta row */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-3)', flexWrap: 'wrap', marginBottom: 'var(--sp-6)', paddingBottom: 'var(--sp-4)', borderBottom: '1px solid var(--border)' }}>
        <span className="complaint-id">{complaint.id}</span>
        <span className={statusClass(complaint.status)}>{statusLabel(complaint.status)}</span>
        <span className={priorityClass(complaint.priority)}>{complaint.priority}</span>
        {complaint.overdue && <span className="overdue-tag">{formatOverdueDays(complaint.overdueDays)}</span>}
      </div>

      <div className="complaint-detail">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-5)' }}>
          {/* Description */}
          <div className="panel">
            <div className="panel-header"><span className="label">Description</span></div>
            <div className="panel-body" style={{ fontSize: 'var(--text-base)', lineHeight: 1.7, color: 'var(--text-secondary)' }}>
              {complaint.description}
            </div>
          </div>

          {/* Photo */}
          {photoUrl && (
            <div className="panel">
              <div className="panel-header"><span className="label">Attached photo</span></div>
              <div className="panel-body">
                <div style={{ cursor: 'zoom-in', display: 'inline-block', borderRadius: 'var(--radius-md)', overflow: 'hidden', border: '1px solid var(--border)' }}
                  onClick={() => setImageOpen(true)} role="button" tabIndex={0} onKeyDown={e => e.key === 'Enter' && setImageOpen(true)} aria-label="View full-size photo">
                  <img src={photoUrl} alt="Complaint" style={{ width: '100%', maxWidth: '360px', height: '220px', objectFit: 'cover' }} />
                </div>
              </div>
            </div>
          )}

          {/* History Timeline */}
          <div className="panel">
            <div className="panel-header"><span className="label">Audit history</span></div>
            <div className="panel-body">
              {!complaint.history?.length ? (
                <div className="meta">No history.</div>
              ) : (
                <div className="timeline">
                  {complaint.history.map((entry, i) => (
                    <div key={entry.id} className="timeline-entry">
                      <div className={`timeline-dot ${entry.newStatus === 'RESOLVED' ? 'timeline-dot--resolved' : i === 0 ? 'timeline-dot--accent' : ''}`} />
                      <div className="timeline-timestamp">{formatDate(entry.timestamp)}</div>
                      <div className="timeline-actor">
                        {entry.actor?.name || 'System'} <span className="meta">({entry.actorRole === 'ADMIN' ? 'Admin' : 'Resident'})</span>
                      </div>
                      <div className="timeline-transition">
                        {entry.previousStatus
                          ? <>{statusLabel(entry.previousStatus)} <span style={{ color: 'var(--text-muted)' }}>→</span> {statusLabel(entry.newStatus)}</>
                          : <>Filed as {statusLabel(entry.newStatus)}</>}
                      </div>
                      {entry.note && <div className="timeline-note">{entry.note}</div>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}>
          {/* Resident Info */}
          <div className="panel">
            <div className="panel-header"><span className="label">Resident</span></div>
            <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-3)' }}>
              <Field label="Name" value={complaint.resident?.name} />
              <Field label="Apartment" value={complaint.resident?.apartmentNumber} />
              <Field label="Email" value={complaint.resident?.email} />
              {complaint.resident?.phone && <Field label="Phone" value={complaint.resident.phone} />}
            </div>
          </div>

          {/* Priority Control */}
          <div className="panel">
            <div className="panel-header"><span className="label">Priority</span></div>
            <div className="panel-body" style={{ display: 'flex', gap: 'var(--sp-2)', flexWrap: 'wrap' }}>
              {PRIORITIES.map(p => (
                <button
                  key={p}
                  id={`priority-${p.toLowerCase()}`}
                  className={`priority-badge priority-badge--${p.toLowerCase()}`}
                  style={{ cursor: priorityLoading ? 'not-allowed' : 'pointer', opacity: priorityLoading ? 0.6 : 1, border: complaint.priority === p ? '2px solid currentColor' : undefined }}
                  onClick={() => complaint.priority !== p && handlePriorityChange(p)}
                  disabled={priorityLoading}
                  aria-pressed={complaint.priority === p}
                  aria-label={`Set priority to ${p}`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          {/* Dates */}
          <div className="panel">
            <div className="panel-header"><span className="label">Timeline</span></div>
            <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-3)' }}>
              <Field label="Filed on" value={formatDate(complaint.createdAt)} />
              <Field label="Last updated" value={formatDate(complaint.updatedAt)} />
              {complaint.resolvedAt && <Field label="Resolved on" value={formatDate(complaint.resolvedAt)} />}
              {complaint.overdue && (
                <div>
                  <div className="label" style={{ marginBottom: '4px' }}>Overdue</div>
                  <span className="overdue-tag">{formatOverdueDays(complaint.overdueDays)}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Status Update Modal */}
      {statusModal && (
        <div className="modal-overlay" onClick={() => setStatusModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Update complaint status">
            <div className="modal-header">
              <h2 className="modal-title">Update status</h2>
              <button className="close-btn" onClick={() => setStatusModal(false)} aria-label="Close">&times;</button>
            </div>
            <form onSubmit={handleStatusUpdate}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}>
                <div className="form-group">
                  <label htmlFor="new-status" className="form-label form-label--required">New status</label>
                  <select id="new-status" className="form-select" value={statusForm.status} onChange={e => setStatusForm({ ...statusForm, status: e.target.value })}>
                    {allowedTransitions.map(s => (
                      <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                    ))}
                  </select>
                  <span className="form-hint">Current: {statusLabel(complaint.status)}</span>
                </div>
                <div className="form-group">
                  <label htmlFor="status-note" className="form-label">Note <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>(optional)</span></label>
                  <textarea
                    id="status-note"
                    className="form-textarea"
                    style={{ minHeight: '80px' }}
                    placeholder="Add context for the resident — what's happening, what's been done..."
                    value={statusForm.note}
                    onChange={e => setStatusForm({ ...statusForm, note: e.target.value })}
                    maxLength={500}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn--secondary" onClick={() => setStatusModal(false)} disabled={statusLoading}>Cancel</button>
                <button id="confirm-status-update" type="submit" className="btn btn--primary" disabled={statusLoading}>
                  {statusLoading ? <><span className="spinner spinner--sm spinner--light" /> Updating...</> : 'Update status'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Image Viewer */}
      {imageOpen && photoUrl && (
        <div className="image-viewer-overlay" onClick={() => setImageOpen(false)} role="dialog" aria-label="Full-size complaint photo">
          <img src={photoUrl} alt="Complaint full size" className="image-viewer-img" />
        </div>
      )}
    </div>
  );
}

function Field({ label, value }) {
  return (
    <div>
      <div className="label" style={{ marginBottom: '4px' }}>{label}</div>
      <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-primary)' }}>{value || '--'}</div>
    </div>
  );
}
