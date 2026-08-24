import { useEffect, useState } from 'react';

/**
 * CustomCursor — Fluid magnetic ambient cursor
 * Completely suppresses all glow/halos over 3D canvases, sandbox tiles, and .no-cursor-glow containers.
 */
export default function CustomCursor() {
  const [pos, setPos] = useState({ x: -100, y: -100 });
  const [trail, setTrail] = useState({ x: -100, y: -100 });
  const [hovered, setHovered] = useState(false);
  const [clicked, setClicked] = useState(false);
  const [visible, setVisible] = useState(false);
  const [suppressed, setSuppressed] = useState(false);

  useEffect(() => {
    if (window.matchMedia('(pointer: coarse)').matches) return;

    let mouseX = -100;
    let mouseY = -100;
    let trailX = -100;
    let trailY = -100;
    let animId;

    const onMouseMove = (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      setPos({ x: mouseX, y: mouseY });
      if (!visible) setVisible(true);

      const target = e.target;

      // Comprehensive suppression over any 3D canvas, tile, or container
      const is3DZone = Boolean(
        target.tagName === 'CANVAS' ||
        target.closest('.no-cursor-glow, canvas, [data-no-glow="true"], .three-container')
      );
      setSuppressed(is3DZone);

      const isClickable = Boolean(target.closest('button, a, input, select, textarea, [role="button"], .interactive-card'));
      setHovered(isClickable && !is3DZone);
    };

    const onMouseDown = () => setClicked(true);
    const onMouseUp = () => setClicked(false);
    const onMouseLeave = () => setVisible(false);
    const onMouseEnter = () => setVisible(true);

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    document.addEventListener('mouseleave', onMouseLeave);
    document.addEventListener('mouseenter', onMouseEnter);

    const loop = () => {
      trailX += (mouseX - trailX) * 0.22;
      trailY += (mouseY - trailY) * 0.22;
      setTrail({ x: trailX, y: trailY });
      animId = requestAnimationFrame(loop);
    };
    loop();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      document.removeEventListener('mouseleave', onMouseLeave);
      document.removeEventListener('mouseenter', onMouseEnter);
    };
  }, [visible]);

  if (!visible || suppressed) return null;

  return (
    <>
      {/* Outer subtle halo */}
      <div
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: hovered ? '38px' : '22px',
          height: hovered ? '38px' : '22px',
          borderRadius: '50%',
          border: '1.5px solid var(--accent)',
          background: hovered ? 'var(--accent-faint)' : 'transparent',
          transform: `translate3d(${trail.x}px, ${trail.y}px, 0) translate(-50%, -50%) scale(${clicked ? 0.85 : 1})`,
          transition: 'width 0.18s ease, height 0.18s ease, background 0.18s ease, transform 0.05s linear',
          pointerEvents: 'none',
          zIndex: 99999,
          opacity: 0.65,
          mixBlendMode: 'difference',
        }}
      />

      {/* Inner precise dot */}
      <div
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '5px',
          height: '5px',
          borderRadius: '50%',
          background: 'var(--accent)',
          transform: `translate3d(${pos.x}px, ${pos.y}px, 0) translate(-50%, -50%)`,
          pointerEvents: 'none',
          zIndex: 99999,
          transition: 'transform 0.02s linear',
        }}
      />
    </>
  );
}
