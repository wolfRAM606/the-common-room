import { sounds } from '../../utils/soundEffects';

/**
 * TiltCard — Subtle, Refined SaaS Card Component
 * Replaces aggressive jiggle/perspective tilt with calm, professional border illumination & micro-lift.
 */
export default function TiltCard({
  children,
  className = '',
  style = {},
  onClick,
  onMouseEnter,
  ...props
}) {
  const handleMouseEnter = (e) => {
    sounds.playHover();
    if (onMouseEnter) onMouseEnter(e);
  };

  const handleClick = (e) => {
    sounds.playClick();
    if (onClick) onClick(e);
  };

  return (
    <div
      className={`panel saas-card ${className}`}
      style={{
        position: 'relative',
        transition: 'border-color var(--transition-base), background-color var(--transition-base), box-shadow var(--transition-base)',
        ...style,
      }}
      onMouseEnter={handleMouseEnter}
      onClick={handleClick}
      {...props}
    >
      {children}
    </div>
  );
}
