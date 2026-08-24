import { useState, useEffect } from 'react';
import { getSettings, updateSettings } from '../../services/admin';
import { useToast } from '../../context/ToastContext';
import { extractApiError } from '../../utils/helpers';

export default function AdminSettings() {
  const toast = useToast();
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getSettings().then(s => {
      setSettings(s);
      setForm({
        overdueThresholdDays: s.overdueThresholdDays,
        societyName: s.societyName || '',
        contactEmail: s.contactEmail || '',
      });
    }).catch(console.error).finally(() => setLoading(false));
  }, []);

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await updateSettings({
        overdueThresholdDays: Number(form.overdueThresholdDays),
        societyName: form.societyName,
        contactEmail: form.contactEmail || null,
      });
      setSettings(updated);
      toast('Settings saved.', 'success');
    } catch (err) {
      toast(extractApiError(err), 'error');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="page-loading"><div className="spinner spinner--lg" /></div>;

  return (
    <div style={{ maxWidth: '540px' }}>
      <div className="page-header">
        <div className="page-header__left">
          <div className="page-header__eyebrow">Admin</div>
          <h1 className="page-title">Settings</h1>
        </div>
      </div>

      <form onSubmit={handleSave}>
        <div className="panel" style={{ marginBottom: 'var(--sp-5)' }}>
          <div className="panel-header"><span className="section-title">Society information</span></div>
          <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-5)' }}>
            <div className="form-group">
              <label htmlFor="society-name" className="form-label">Society name</label>
              <input id="society-name" type="text" className="form-input" value={form.societyName || ''} onChange={e => setForm({ ...form, societyName: e.target.value })} placeholder="e.g. The Common Room" />
            </div>
            <div className="form-group">
              <label htmlFor="contact-email" className="form-label">Administrative contact email</label>
              <input id="contact-email" type="email" className="form-input" value={form.contactEmail || ''} onChange={e => setForm({ ...form, contactEmail: e.target.value })} placeholder="admin@yoursociety.in" />
              <span className="form-hint">Used in system notification emails sent to residents.</span>
            </div>
          </div>
        </div>

        <div className="panel" style={{ marginBottom: 'var(--sp-5)' }}>
          <div className="panel-header"><span className="section-title">Complaint management</span></div>
          <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-5)' }}>
            <div className="form-group">
              <label htmlFor="overdue-threshold" className="form-label form-label--required">Overdue threshold (days)</label>
              <input
                id="overdue-threshold"
                type="number"
                className="form-input"
                min="1"
                max="365"
                value={form.overdueThresholdDays}
                onChange={e => setForm({ ...form, overdueThresholdDays: e.target.value })}
                required
                style={{ maxWidth: '160px' }}
              />
              <span className="form-hint">
                Complaints that remain unresolved past this many days will be flagged as overdue.
                Current setting: <strong>{settings?.overdueThresholdDays} day{settings?.overdueThresholdDays !== 1 ? 's' : ''}</strong>.
              </span>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 'var(--sp-3)' }}>
          <button id="save-settings-btn" type="submit" className="btn btn--primary" disabled={saving}>
            {saving ? <><span className="spinner spinner--sm spinner--light" /> Saving...</> : 'Save settings'}
          </button>
        </div>
      </form>

      {/* Info */}
      <div style={{ marginTop: 'var(--sp-8)', padding: 'var(--sp-4)', background: 'var(--bg-raised)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
        <div className="label" style={{ marginBottom: '6px' }}>About overdue detection</div>
        <div style={{ fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.6 }}>
          Overdue status is computed in real-time based on a complaint's age and current status.
          Resolved complaints are never marked overdue. The threshold applies to all open and in-progress complaints.
        </div>
      </div>
    </div>
  );
}
