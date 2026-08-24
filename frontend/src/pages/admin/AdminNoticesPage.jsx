import { useState, useEffect } from 'react';
import { listNotices, createNotice, updateNotice, deleteNotice } from '../../services/notices';
import { useToast } from '../../context/ToastContext';
import { formatDate, extractApiError } from '../../utils/helpers';

export default function AdminNoticesPage() {
  const toast = useToast();
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ title: '', content: '', important: false });
  const [saving, setSaving] = useState(false);

  const load = () => listNotices().then(setNotices).catch(console.error).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  function openCreate() {
    setEditing(null);
    setForm({ title: '', content: '', important: false });
    setModal(true);
  }

  function openEdit(n) {
    setEditing(n);
    setForm({ title: n.title, content: n.content, important: n.important });
    setModal(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!form.title.trim() || !form.content.trim()) {
      toast('Title and content are required.', 'error');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await updateNotice(editing.id, form);
        toast('Notice updated.', 'success');
      } else {
        await createNotice(form);
        toast('Notice posted.', 'success');
      }
      setModal(false);
      load();
    } catch (err) {
      toast(extractApiError(err), 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this notice? This cannot be undone.')) return;
    try {
      await deleteNotice(id);
      toast('Notice deleted.', 'success');
      load();
    } catch (err) {
      toast(extractApiError(err), 'error');
    }
  }

  async function toggleImportant(n) {
    try {
      await updateNotice(n.id, { important: !n.important });
      toast(n.important ? 'Notice unpinned.' : 'Notice pinned.', 'success');
      load();
    } catch (err) {
      toast(extractApiError(err), 'error');
    }
  }

  const important = notices.filter(n => n.important);
  const regular = notices.filter(n => !n.important);

  if (loading) return <div className="page-loading"><div className="spinner spinner--lg" /></div>;

  return (
    <div>
      <div className="page-header">
        <div className="page-header__left">
          <div className="page-header__eyebrow">Admin</div>
          <h1 className="page-title">Notices</h1>
        </div>
        <div className="page-header__actions">
          <button id="create-notice-btn" className="btn btn--primary" onClick={openCreate}>Post notice</button>
        </div>
      </div>

      {notices.length === 0 ? (
        <div className="panel empty-state">
          <div className="empty-state__title">No notices have been posted.</div>
          <div className="empty-state__body">Post a notice to inform all residents about society matters.</div>
          <button className="btn btn--primary btn--sm" style={{ marginTop: '8px' }} onClick={openCreate}>Post first notice</button>
        </div>
      ) : (
        <div>
          {important.length > 0 && (
            <div style={{ marginBottom: 'var(--sp-8)' }}>
              <div className="label label--accent" style={{ marginBottom: 'var(--sp-4)' }}>Pinned notices</div>
              {important.map(n => <NoticeRow key={n.id} notice={n} onEdit={openEdit} onDelete={handleDelete} onToggle={toggleImportant} />)}
            </div>
          )}
          {regular.length > 0 && (
            <div>
              <div className="label" style={{ marginBottom: 'var(--sp-4)' }}>All notices</div>
              {regular.map(n => <NoticeRow key={n.id} notice={n} onEdit={openEdit} onDelete={handleDelete} onToggle={toggleImportant} />)}
            </div>
          )}
        </div>
      )}

      {/* Create / Edit Modal */}
      {modal && (
        <div className="modal-overlay" onClick={() => setModal(false)}>
          <div className="modal" style={{ maxWidth: '640px' }} onClick={e => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="modal-header">
              <h2 className="modal-title">{editing ? 'Edit notice' : 'Post a notice'}</h2>
              <button className="close-btn" onClick={() => setModal(false)} aria-label="Close">&times;</button>
            </div>
            <form onSubmit={handleSave}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}>
                <div className="form-group">
                  <label htmlFor="notice-title" className="form-label form-label--required">Title</label>
                  <input id="notice-title" type="text" className="form-input" placeholder="e.g. Water Supply Interruption" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label htmlFor="notice-content" className="form-label form-label--required">Content</label>
                  <textarea id="notice-content" className="form-textarea" style={{ minHeight: '140px' }} placeholder="Provide clear, informative content for residents." value={form.content} onChange={e => setForm({ ...form, content: e.target.value })} required />
                </div>
                <label style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-3)', cursor: 'pointer', fontSize: 'var(--text-sm)', fontWeight: 500 }}>
                  <input id="notice-important" type="checkbox" checked={form.important} onChange={e => setForm({ ...form, important: e.target.checked })} />
                  Mark as important (pinned to top, residents notified by email)
                </label>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn--secondary" onClick={() => setModal(false)} disabled={saving}>Cancel</button>
                <button id="save-notice-btn" type="submit" className="btn btn--primary" disabled={saving}>
                  {saving ? <><span className="spinner spinner--sm spinner--light" /> Saving...</> : editing ? 'Save changes' : 'Post notice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function NoticeRow({ notice, onEdit, onDelete, onToggle }) {
  return (
    <div className={`notice-card${notice.important ? ' notice-card--important' : ''}`} style={{ marginBottom: 'var(--sp-3)' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--sp-4)' }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-3)', marginBottom: '4px' }}>
            {notice.important && <span className="label label--accent">Important</span>}
            <span className="notice-card__title">{notice.title}</span>
          </div>
          <div className="notice-card__content" style={{ marginBottom: '8px' }}>{notice.content}</div>
          <div className="notice-card__meta">{formatDate(notice.createdAt)} &middot; {notice.author?.name}</div>
        </div>
        <div style={{ display: 'flex', gap: 'var(--sp-2)', flexShrink: 0 }}>
          <button className="btn btn--ghost btn--sm" onClick={() => onToggle(notice)} aria-label={notice.important ? 'Unpin notice' : 'Pin as important'}>
            {notice.important ? 'Unpin' : 'Pin'}
          </button>
          <button className="btn btn--ghost btn--sm" onClick={() => onEdit(notice)} aria-label="Edit notice">Edit</button>
          <button className="btn btn--danger btn--sm" onClick={() => onDelete(notice.id)} aria-label="Delete notice">Delete</button>
        </div>
      </div>
    </div>
  );
}
