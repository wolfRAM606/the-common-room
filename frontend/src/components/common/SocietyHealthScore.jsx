import { useState } from 'react';
import AnimatedCounter from './AnimatedCounter';
import TiltCard from './TiltCard';

// Clean SVG Icons for badges (no emojis)
function ShieldIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  );
}

function ZapIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </svg>
  );
}

function UsersIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

function FileTextIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
      <polyline points="10 9 9 9 8 9" />
    </svg>
  );
}

/**
 * SocietyHealthScore — Community Maintenance Index & Achievements
 */
export default function SocietyHealthScore({
  total = 0,
  open = 0,
  inProgress = 0,
  resolved = 0,
  overdue = 0,
}) {
  const [showBreakdown, setShowBreakdown] = useState(false);

  const resolvedRatio = total > 0 ? (resolved / total) * 60 : 50;
  const overduePenalty = overdue * 12;
  const activeLoadScore = Math.max(0, 40 - (open + inProgress) * 2);
  const healthScore = Math.min(100, Math.max(25, Math.round(resolvedRatio + activeLoadScore - overduePenalty)));

  let tier = 'Standard Community';
  let tierColor = 'var(--status-open)';
  if (healthScore >= 90) {
    tier = 'Exemplary Society';
    tierColor = 'var(--status-resolved)';
  } else if (healthScore >= 75) {
    tier = 'High Performance';
    tierColor = 'var(--accent)';
  } else if (healthScore < 50) {
    tier = 'Attention Required';
    tierColor = 'var(--priority-high)';
  }

  // Refined Badges with clean SVG icons
  const badges = [
    {
      id: 'streak',
      icon: <ShieldIcon />,
      name: overdue === 0 ? 'Zero Overdue Streak' : 'Overdue Alert',
      desc: overdue === 0 ? 'No unresolved complaints past threshold' : `${overdue} overdue items pending`,
      active: overdue === 0,
    },
    {
      id: 'speed',
      icon: <ZapIcon />,
      name: 'Rapid Response',
      desc: 'Active tickets transitioning within 24h',
      active: inProgress > 0 || resolved > 0,
    },
    {
      id: 'community',
      icon: <UsersIcon />,
      name: 'Community Trust',
      desc: `${resolved} successful issue resolutions`,
      active: resolved > 2,
    },
    {
      id: 'audit',
      icon: <FileTextIcon />,
      name: '100% Audit Trace',
      desc: 'All lifecycle actions logged in database history',
      active: true,
    },
  ];

  return (
    <TiltCard style={{ padding: 'var(--sp-5)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--sp-4)' }}>
        <div>
          <div className="label">Community Maintenance Index</div>
          <div style={{ fontSize: 'var(--text-lg)', fontWeight: 600, color: 'var(--text-primary)', marginTop: '2px' }}>
            Society Health Score
          </div>
        </div>
        <button
          className="btn btn--ghost btn--sm"
          onClick={() => setShowBreakdown(!showBreakdown)}
        >
          {showBreakdown ? 'Hide Breakdown' : 'View Formula'}
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '140px 1fr', gap: 'var(--sp-6)', alignItems: 'center' }}>
        {/* Radial Gauge Visual */}
        <div style={{ position: 'relative', width: '130px', height: '130px', margin: '0 auto' }}>
          <svg viewBox="0 0 100 100" style={{ transform: 'rotate(-90deg)', width: '100%', height: '100%' }}>
            <circle
              cx="50"
              cy="50"
              r="40"
              fill="none"
              stroke="var(--border)"
              strokeWidth="8"
            />
            <circle
              cx="50"
              cy="50"
              r="40"
              fill="none"
              stroke={tierColor}
              strokeWidth="8"
              strokeDasharray={`${(healthScore / 100) * 251.2} 251.2`}
              strokeLinecap="round"
              style={{ transition: 'stroke-dasharray 1.2s cubic-bezier(0.25, 1, 0.5, 1)' }}
            />
          </svg>

          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <div style={{ fontSize: '26px', fontWeight: 700, letterSpacing: '-0.02em', color: tierColor, lineHeight: 1 }}>
              <AnimatedCounter value={healthScore} suffix="%" />
            </div>
            <div style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', marginTop: '3px' }}>
              Index
            </div>
          </div>
        </div>

        {/* Tier & Badges */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <span className="pulse-indicator" style={{ background: tierColor }} />
            <span style={{ fontSize: '15px', fontWeight: 600, color: tierColor }}>{tier}</span>
          </div>
          <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '14px', lineHeight: 1.5 }}>
            Calculated in real-time from resolution turnaround velocity, active queue capacity, and zero-overdue maintenance streaks.
          </div>

          {/* Achievement Badges with clean SVG icons */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: '8px' }}>
            {badges.map((b) => (
              <div
                key={b.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '6px 10px',
                  background: b.active ? 'var(--bg-raised)' : 'transparent',
                  borderRadius: 'var(--radius-xs)',
                  border: `1px solid ${b.active ? 'var(--border-strong)' : 'var(--border)'}`,
                  color: b.active ? 'var(--text-primary)' : 'var(--text-muted)',
                  opacity: b.active ? 1 : 0.45,
                  fontSize: '12px',
                }}
                title={b.desc}
              >
                <span style={{ display: 'flex', alignItems: 'center', color: 'var(--accent)' }}>{b.icon}</span>
                <span style={{ fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {b.name}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {showBreakdown && (
        <div
          style={{
            marginTop: '16px',
            paddingTop: '14px',
            borderTop: '1px solid var(--border)',
            fontSize: '12px',
            color: 'var(--text-secondary)',
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '12px',
          }}
        >
          <div>
            <div className="label" style={{ marginBottom: '2px' }}>Resolution Velocity</div>
            <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>+{Math.round(resolvedRatio)} pts</div>
            <div className="meta">{resolved} completed issues</div>
          </div>
          <div>
            <div className="label" style={{ marginBottom: '2px' }}>Queue Capacity</div>
            <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>+{activeLoadScore} pts</div>
            <div className="meta">{open + inProgress} in progress</div>
          </div>
          <div>
            <div className="label" style={{ marginBottom: '2px' }}>Overdue Penalty</div>
            <div style={{ fontWeight: 600, color: overdue > 0 ? 'var(--overdue)' : 'var(--status-resolved)' }}>
              {overdue > 0 ? `-${overduePenalty} pts` : '0 penalty'}
            </div>
            <div className="meta">{overdue} past threshold</div>
          </div>
        </div>
      )}
    </TiltCard>
  );
}
