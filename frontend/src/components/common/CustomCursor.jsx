import { useEffect, useState } from 'react';

/**
 * CustomCursor — Fluid magnetic ambient cursor halo
 * Automatically disables glow when hovering over 3D canvases and .no-cursor-glow containers.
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

      // Suppress glow on 3D canvases and interactive 3D sandboxes
      const is3DZone = target.closest('.no-cursor-glow, canvas');
      setSuppressed(Boolean(is3DZone));

      const isClickable = target.closest('button, a, input, select, textarea, [role="button"], .interactive-card');
      setHovered(Boolean(isClickable) && !is3DZone);
    };

    const onMouseDown = () => setClicked(true);
    const onMouseUp = () => setClicked(false);
    const onMouseLeave = () => setVisible(false);
    const onMouseEnter = () => setVisible(true);

    window.addEventListener('mousemove', onMouseMove);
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
      {/* Outer ambient trailing halo */}
      <div
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: hovered ? '44px' : '24px',
          height: hovered ? '44px' : '24px',
          borderRadius: '50%',
          border: '1.5px solid var(--accent)',
          background: hovered ? 'var(--accent-faint)' : 'transparent',
          transform: `translate3d(${trail.x}px, ${trail.y}px, 0) translate(-50%, -50%) scale(${clicked ? 0.8 : 1})`,
          transition: 'width 0.2s ease, height 0.2s ease, background 0.2s ease, transform 0.05s linear',
          pointerEvents: 'none',
          zIndex: 99999,
          opacity: 0.7,
          mixBlendMode: 'difference',
        }}
      />

      {/* Inner sharp focus dot */}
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
