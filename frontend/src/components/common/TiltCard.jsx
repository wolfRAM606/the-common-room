import { useRef, useState } from 'react';
import { sounds } from '../../utils/soundEffects';

/**
 * TiltCard — 3D Perspective Tilt & Sheen Card
 * Adds tactile physical depth on mouse hover.
 */
export default function TiltCard({
  children,
  className = '',
  style = {},
  maxTilt = 8,
  onClick,
  onMouseEnter,
  ...props
}) {
  const cardRef = useRef(null);
  const [transform, setTransform] = useState('perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)');
  const [glare, setGlare] = useState({ x: 50, y: 50, opacity: 0 });

  const handleMouseMove = (e) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const rotateX = ((y - centerY) / centerY) * -maxTilt;
    const rotateY = ((x - centerX) / centerX) * maxTilt;

    setTransform(`perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(1.02, 1.02, 1.02)`);
    setGlare({
      x: (x / rect.width) * 100,
      y: (y / rect.height) * 100,
      opacity: 0.12,
    });
  };

  const handleMouseLeave = () => {
    setTransform('perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)');
    setGlare({ x: 50, y: 50, opacity: 0 });
  };

  const handleMouseEnterInternal = (e) => {
    sounds.playHover();
    if (onMouseEnter) onMouseEnter(e);
  };

  const handleClickInternal = (e) => {
    sounds.playClick();
    if (onClick) onClick(e);
  };

  return (
    <div
      ref={cardRef}
      className={`panel interactive-card ${className}`}
      style={{
        position: 'relative',
        transform,
        transition: 'transform 0.18s cubic-bezier(0.25, 1, 0.5, 1), box-shadow 0.2s ease, border-color 0.2s ease',
        transformStyle: 'preserve-3d',
        willChange: 'transform',
        overflow: 'hidden',
        ...style,
      }}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnterInternal}
      onMouseLeave={handleMouseLeave}
      onClick={handleClickInternal}
      {...props}
    >
      {/* Subtle Specular Sheen Glare */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          background: `radial-gradient(circle at ${glare.x}% ${glare.y}%, rgba(255,255,255,${glare.opacity}) 0%, transparent 60%)`,
          transition: 'opacity 0.25s ease',
          zIndex: 2,
        }}
      />
      <div style={{ position: 'relative', zIndex: 1, width: '100%', height: '100%' }}>
        {children}
      </div>
    </div>
  );
}
