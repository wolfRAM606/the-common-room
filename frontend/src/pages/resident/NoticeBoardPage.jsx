import { useState, useEffect } from 'react';
import { listNotices } from '../../services/notices';
import { formatDate } from '../../utils/helpers';

export default function NoticeBoardPage() {
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    listNotices()
      .then(setNotices)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const important = notices.filter(n => n.important);
  const regular = notices.filter(n => !n.important);

  if (loading) return <div className="page-loading"><div className="spinner spinner--lg" /></div>;

  return (
    <div>
      <div className="page-header">
        <div className="page-header__left">
          <div className="page-header__eyebrow">Society</div>
          <h1 className="page-title">Notice Board</h1>
        </div>
      </div>

      {/* Important notices */}
      {important.length > 0 && (
        <div style={{ marginBottom: 'var(--sp-8)' }}>
          <div className="label label--accent" style={{ marginBottom: 'var(--sp-4)' }}>Pinned notices</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-3)' }}>
            {important.map(n => (
              <NoticeCard key={n.id} notice={n} onClick={() => setSelected(n)} />
            ))}
          </div>
        </div>
      )}

      {/* Regular notices */}
      {regular.length > 0 && (
        <div>
          <div className="label" style={{ marginBottom: 'var(--sp-4)' }}>Recent notices</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-3)' }}>
            {regular.map(n => (
              <NoticeCard key={n.id} notice={n} onClick={() => setSelected(n)} />
            ))}
          </div>
        </div>
      )}

      {notices.length === 0 && (
        <div className="panel empty-state">
          <div className="empty-state__title">No notices have been posted recently.</div>
          <div className="empty-state__body">Society announcements and important updates will appear here.</div>
        </div>
      )}

      {/* Notice detail modal */}
      {selected && (
        <div className="modal-overlay" onClick={() => setSelected(null)}>
          <div className="modal" style={{ maxWidth: '640px' }} onClick={e => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={selected.title}>
            <div className="modal-header">
              <div>
                {selected.important && <div className="label label--accent" style={{ marginBottom: '4px' }}>Important</div>}
                <h2 className="modal-title">{selected.title}</h2>
              </div>
              <button className="close-btn" onClick={() => setSelected(null)} aria-label="Close">&times;</button>
            </div>
            <div className="modal-body">
              <div className="meta" style={{ marginBottom: 'var(--sp-5)' }}>
                {formatDate(selected.createdAt)} &middot; Posted by {selected.author?.name || 'Administration'}
              </div>
              <div style={{ fontSize: 'var(--text-base)', lineHeight: 1.7, color: 'var(--text-secondary)', whiteSpace: 'pre-wrap' }}>
                {selected.content}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function NoticeCard({ notice, onClick }) {
  return (
    <div
      className={`notice-card${notice.important ? ' notice-card--important' : ''}`}
      onClick={onClick}
      style={{ cursor: 'pointer' }}
      role="button"
      tabIndex={0}
      onKeyDown={e => e.key === 'Enter' && onClick()}
      aria-label={`Read notice: ${notice.title}`}
    >
      <div className="notice-card__header">
        <div className="notice-card__title">{notice.title}</div>
        {notice.important && <div className="label label--accent">Important</div>}
      </div>
      <div className="notice-card__content">{notice.content}</div>
      <div className="notice-card__meta" style={{ marginTop: '10px' }}>
        {formatDate(notice.createdAt)} &middot; {notice.author?.name || 'Administration'}
      </div>
    </div>
  );
}
