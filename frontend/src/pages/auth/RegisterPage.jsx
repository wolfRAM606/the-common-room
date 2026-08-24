import { Suspense, lazy, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { register as apiRegister } from '../../services/auth';
import { useAuth } from '../../context/AuthContext';
import { extractApiError } from '../../utils/helpers';

const BuildingScene = lazy(() => import('../../components/three/BuildingScene'));

export default function RegisterPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', apartmentNumber: '', phone: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function update(field) {
    return (e) => setForm({ ...form, [field]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    setLoading(true);
    try {
      const { token, user } = await apiRegister(form);
      signIn(token, user);
      navigate('/overview', { replace: true });
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-layout">
      <div className="auth-left">
        <div style={{ position: 'absolute', inset: 0, opacity: 0.65 }}>
          <Suspense fallback={null}>
            <BuildingScene floors={10} highlightFloor={6} interactive={true} />
          </Suspense>
        </div>
        <div className="auth-left__content">
          <div className="auth-left__bar" />
          <p className="auth-left__the">The</p>
          <h1 className="auth-left__name">Common Room</h1>
          <p className="auth-left__tagline">Life around home, handled.</p>
        </div>
      </div>

      <div className="auth-right">
        <h2 className="auth-form__title">Create account</h2>
        <p className="auth-form__subtitle">Register as a resident of this society.</p>

        <form className="auth-form__stack" onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="name" className="form-label form-label--required">Full name</label>
            <input id="name" type="text" className="form-input" placeholder="Ananya Iyer" value={form.name} onChange={update('name')} required />
          </div>

          <div className="form-group">
            <label htmlFor="reg-email" className="form-label form-label--required">Email address</label>
            <input id="reg-email" type="email" className="form-input" placeholder="you@example.com" value={form.email} onChange={update('email')} required autoComplete="email" />
          </div>

          <div className="form-group">
            <label htmlFor="apartment" className="form-label form-label--required">Apartment / Flat number</label>
            <input id="apartment" type="text" className="form-input" placeholder="e.g. 4B" value={form.apartmentNumber} onChange={update('apartmentNumber')} required />
          </div>

          <div className="form-group">
            <label htmlFor="phone" className="form-label">Phone number <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>(optional)</span></label>
            <input id="phone" type="tel" className="form-input" placeholder="+91 98765 XXXXX" value={form.phone} onChange={update('phone')} />
          </div>

          <div className="form-group">
            <label htmlFor="reg-password" className="form-label form-label--required">Password</label>
            <input id="reg-password" type="password" className="form-input" placeholder="At least 8 characters" value={form.password} onChange={update('password')} required autoComplete="new-password" />
            <span className="form-hint">Minimum 8 characters.</span>
          </div>

          {error && <div className="form-error" role="alert">{error}</div>}

          <button id="register-submit" type="submit" className="btn btn--primary btn--lg" disabled={loading} style={{ width: '100%', marginTop: '8px' }}>
            {loading ? <><span className="spinner spinner--sm spinner--light" /> Creating account...</> : 'Create account'}
          </button>
        </form>

        <p className="auth-form__link">
          Already registered? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
