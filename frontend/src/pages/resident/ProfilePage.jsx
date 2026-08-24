import { useAuth } from '../../context/AuthContext';
import { formatDate } from '../../utils/helpers';

export default function ProfilePage() {
  const { user } = useAuth();

  return (
    <div style={{ maxWidth: '500px' }}>
      <div className="page-header">
        <div className="page-header__left">
          <div className="page-header__eyebrow">Account</div>
          <h1 className="page-title">Profile</h1>
        </div>
      </div>

      <div className="panel">
        <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)' }}>
          <Field label="Full name" value={user?.name} />
          <Field label="Email address" value={user?.email} />
          {user?.apartmentNumber && <Field label="Apartment" value={user.apartmentNumber} />}
          {user?.phone && <Field label="Phone" value={user.phone} />}
          <Field label="Role" value={user?.role === 'ADMIN' ? 'Administrator' : 'Resident'} />
          <Field label="Member since" value={formatDate(user?.createdAt)} />
        </div>
      </div>

      <div style={{ marginTop: 'var(--sp-5)', padding: 'var(--sp-4)', background: 'var(--bg-raised)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
        <div className="label" style={{ marginBottom: '6px' }}>Account security</div>
        <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
          To change your password or update contact details, please contact the society administration.
        </div>
      </div>
    </div>
  );
}

function Field({ label, value }) {
  return (
    <div>
      <div className="label" style={{ marginBottom: '4px' }}>{label}</div>
      <div style={{ fontSize: 'var(--text-base)', color: 'var(--text-primary)' }}>{value || '--'}</div>
    </div>
  );
}
