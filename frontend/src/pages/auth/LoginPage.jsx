import { Suspense, lazy, useState } from 'react';
import { Link } from 'react-router-dom';
import { login as apiLogin } from '../../services/auth';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { extractApiError } from '../../utils/helpers';

const BuildingScene = lazy(() => import('../../components/three/BuildingScene'));

export default function LoginPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { token, user } = await apiLogin(form);
      signIn(token, user);
      navigate(user.role === 'ADMIN' ? '/admin/operations' : '/overview', { replace: true });
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-layout">
      {/* Left — 3D Building + Identity */}
      <div className="auth-left">
        {/* Three.js building fills the background */}
        <div style={{ position: 'absolute', inset: 0, opacity: 0.7 }}>
          <Suspense fallback={null}>
            <BuildingScene floors={10} highlightFloor={4} interactive={true} compact={false} />
          </Suspense>
        </div>

        {/* Content overlay */}
        <div className="auth-left__content">
          <div className="auth-left__bar" />
          <p className="auth-left__the">The</p>
          <h1 className="auth-left__name">Common Room</h1>
          <p className="auth-left__tagline">Life around home, handled.</p>
        </div>
      </div>

      {/* Right — Login Form */}
      <div className="auth-right">
        <h2 className="auth-form__title">Sign in</h2>
        <p className="auth-form__subtitle">Enter your registered email and password.</p>

        <form className="auth-form__stack" onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="email" className="form-label form-label--required">Email address</label>
            <input
              id="email"
              type="email"
              className="form-input"
              placeholder="you@example.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
              autoComplete="email"
            />
          </div>

          <div className="form-group">
            <label htmlFor="password" className="form-label form-label--required">Password</label>
            <input
              id="password"
              type="password"
              className="form-input"
              placeholder="••••••••"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
              autoComplete="current-password"
            />
          </div>

          {error && <div className="form-error" role="alert">{error}</div>}

          <button
            id="login-submit"
            type="submit"
            className="btn btn--primary btn--lg"
            disabled={loading}
            style={{ width: '100%', marginTop: '8px' }}
          >
            {loading ? <><span className="spinner spinner--sm spinner--light" /> Signing in...</> : 'Sign in'}
          </button>
        </form>

        <p className="auth-form__link">
          New resident? <Link to="/register">Create an account</Link>
        </p>

        {/* Demo credentials hint */}
        <div style={{ marginTop: '32px', padding: '16px', background: 'var(--bg-raised)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
          <div className="label" style={{ marginBottom: '8px' }}>Demo credentials</div>
          <div style={{ fontSize: '13px', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <div><strong>Admin:</strong> admin@thecommonroom.in / admin123</div>
            <div><strong>Resident:</strong> ananya.iyer@resident.in / resident123</div>
          </div>
        </div>
      </div>
    </div>
  );
}
