import { Suspense, lazy } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const BuildingScene = lazy(() => import('../components/three/BuildingScene'));

export default function NotFoundPage() {
  const { user } = useAuth();
  const home = user ? (user.role === 'ADMIN' ? '/admin/operations' : '/overview') : '/login';

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-nav)', display: 'grid', gridTemplateColumns: '1fr 440px' }}>
      <div style={{ position: 'relative', opacity: 0.6 }}>
        <Suspense fallback={null}>
          <BuildingScene floors={8} highlightFloor={-1} interactive={false} />
        </Suspense>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: 'var(--sp-10)', borderLeft: '1px solid var(--border-nav)' }}>
        <div style={{ fontSize: 'var(--text-3xl)', fontWeight: 600, color: 'var(--text-on-dark)', letterSpacing: 'var(--tracking-tight)', marginBottom: 'var(--sp-2)' }}>404</div>
        <div style={{ fontSize: 'var(--text-xl)', fontWeight: 500, color: 'var(--text-on-dark)', marginBottom: 'var(--sp-4)' }}>This room doesn't exist.</div>
        <div style={{ fontSize: 'var(--text-base)', color: 'var(--text-on-dark-muted)', lineHeight: 1.6, marginBottom: 'var(--sp-8)', maxWidth: '280px' }}>
          The page you're looking for couldn't be found. It may have been moved or the link is incorrect.
        </div>
        <Link to={home} className="btn btn--primary" style={{ alignSelf: 'flex-start' }}>Return home</Link>
      </div>
    </div>
  );
}
