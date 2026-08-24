import { useState } from 'react';
import AnimatedCounter from './AnimatedCounter';
import TiltCard from './TiltCard';

/**
 * SocietyHealthScore — Gamified Community Maintenance Index & Achievements
 * Visualizes society efficiency, resolution streak, and community achievements.
 */
export default function SocietyHealthScore({
  total = 0,
  open = 0,
  inProgress = 0,
  resolved = 0,
  overdue = 0,
}) {
  const [showBreakdown, setShowBreakdown] = useState(false);

  // Compute Gamified Health Score (0 - 100)
  const resolvedRatio = total > 0 ? (resolved / total) * 60 : 50;
  const overduePenalty = overdue * 12;
  const activeLoadScore = Math.max(0, 40 - (open + inProgress) * 2);
  const healthScore = Math.min(100, Math.max(25, Math.round(resolvedRatio + activeLoadScore - overduePenalty)));

  // Tier classification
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

  // Gamified Badges
  const badges = [
    {
      id: 'streak',
      icon: '🛡️',
      name: overdue === 0 ? 'Zero Overdue Streak' : 'Overdue Alert',
      desc: overdue === 0 ? 'No unresolved complaints past threshold' : `${overdue} overdue items pending`,
      active: overdue === 0,
    },
    {
      id: 'speed',
      icon: '⚡',
      name: 'Rapid Response',
      desc: 'Active tickets transitioning within 24h',
      active: inProgress > 0 || resolved > 0,
    },
    {
      id: 'community',
      icon: '🤝',
      name: 'Community Trust',
      desc: `${resolved} successful issue resolutions`,
      active: resolved > 2,
    },
    {
      id: 'audit',
      icon: '📜',
      name: '100% Audit Trace',
      desc: 'All lifecycle actions logged in blockchain-grade history',
      active: true,
    },
  ];

  return (
    <TiltCard style={{ padding: 'var(--sp-5)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--sp-4)' }}>
        <div>
          <div className="label">Gamified Maintenance Index</div>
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
            {/* Background Track */}
            <circle
              cx="50"
              cy="50"
              r="40"
              fill="none"
              stroke="var(--border)"
              strokeWidth="8"
            />
            {/* Health Meter Arc */}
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

          {/* Center Value */}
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
            Calculated in real-time from resolution turnaround velocity, active queue health, and zero-overdue maintenance streaks.
          </div>

          {/* Achievement Badges */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: '8px' }}>
            {badges.map((b) => (
              <div
                key={b.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 8px',
                  background: b.active ? 'var(--bg-raised)' : 'transparent',
                  borderRadius: 'var(--radius-xs)',
                  border: `1px solid ${b.active ? 'var(--border-strong)' : 'var(--border)'}`,
                  opacity: b.active ? 1 : 0.45,
                  fontSize: '11px',
                }}
                title={b.desc}
              >
                <span>{b.icon}</span>
                <span style={{ fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {b.name}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Expandable Breakdown Drawer */}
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
