import { useEffect, useRef, useState } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { sounds } from '../../utils/soundEffects';

/**
 * StatusPillars3D — 3D Infographic Translation of Status Distribution
 *
 * Renders interactive 3D architectural monolith columns for Open, In Progress, and Resolved
 * tickets with dynamic heights proportional to live complaint counts and hover tooltips.
 */
export default function StatusPillars3D({
  open = 0,
  inProgress = 0,
  resolved = 0,
}) {
  const mountRef = useRef(null);
  const { isDark } = useTheme();
  const [hoveredPillar, setHoveredPillar] = useState(null);

  const total = (open + inProgress + resolved) || 1;

  useEffect(() => {
    let renderer, scene, camera, animId;
    let isDragging = false;
    let prevMouse = { x: 0, y: 0 };
    let rotY = 0.4;
    let cameraY = 4.8;

    const interactiveObjects = [];

    import('three').then((THREE) => {
      const mount = mountRef.current;
      if (!mount) return;

      const W = mount.clientWidth || 450;
      const H = mount.clientHeight || 260;

      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(W, H);
      mount.innerHTML = '';
      mount.appendChild(renderer.domElement);

      scene = new THREE.Scene();

      // Camera
      camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 100);
      camera.position.set(6.5, cameraY, 7.5);
      camera.lookAt(0, 1.2, 0);

      // Balanced Lighting
      const ambientLight = new THREE.AmbientLight(isDark ? 0x667788 : 0xf4eee4, isDark ? 1.0 : 1.2);
      scene.add(ambientLight);

      const mainLight = new THREE.DirectionalLight(0xffeedd, isDark ? 1.1 : 1.3);
      mainLight.position.set(8, 12, 6);
      scene.add(mainLight);

      const fillLight = new THREE.DirectionalLight(isDark ? 0x223344 : 0xded6c9, 0.5);
      fillLight.position.set(-6, 4, -6);
      scene.add(fillLight);

      const root = new THREE.Group();

      // Base Platform Plinth
      const baseGeo = new THREE.BoxGeometry(7.2, 0.2, 3.8);
      const baseMat = new THREE.MeshStandardMaterial({
        color: isDark ? 0x1f1d1b : 0xd8d1c5,
        roughness: 0.8,
      });
      const base = new THREE.Mesh(baseGeo, baseMat);
      base.position.y = -0.1;
      root.add(base);

      // Pillars Data
      const maxVal = Math.max(open, inProgress, resolved, 1);
      const pillarConfigs = [
        {
          name: 'Open',
          count: open,
          color: isDark ? 0xd99b66 : 0xc0956e,
          posX: -2.0,
          desc: 'Awaiting triage & vendor assignment',
        },
        {
          name: 'In Progress',
          count: inProgress,
          color: isDark ? 0x5b93d6 : 0x4a7fc1,
          posX: 0.0,
          desc: 'Active on-site work orders',
        },
        {
          name: 'Resolved',
          count: resolved,
          color: isDark ? 0x5fa87d : 0x4a8c65,
          posX: 2.0,
          desc: 'Completed & resident-verified',
        },
      ];

      pillarConfigs.forEach((p) => {
        // Height calculated proportionally (min 0.35, max 2.6)
        const height = Math.max(0.35, (p.count / maxVal) * 2.6);
        const pillarGeo = new THREE.BoxGeometry(1.2, height, 1.2);
        const pillarMat = new THREE.MeshStandardMaterial({
          color: p.color,
          roughness: 0.35,
          metalness: 0.1,
        });
        const pillar = new THREE.Mesh(pillarGeo, pillarMat);
        pillar.position.set(p.posX, height / 2, 0);
        pillar.userData = { ...p, height, percentage: Math.round((p.count / total) * 100) };
        root.add(pillar);
        interactiveObjects.push(pillar);

        // Top Cap Marker
        const capGeo = new THREE.BoxGeometry(1.28, 0.08, 1.28);
        const capMat = new THREE.MeshStandardMaterial({
          color: isDark ? 0xffffff : 0x22201e,
          roughness: 0.4,
        });
        const cap = new THREE.Mesh(capGeo, capMat);
        cap.position.set(p.posX, height + 0.04, 0);
        root.add(cap);
      });

      scene.add(root);

      // Raycasting
      const raycaster = new THREE.Raycaster();
      const mouse = new THREE.Vector2();

      const getIntersection = (e) => {
        const rect = renderer.domElement.getBoundingClientRect();
        mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(mouse, camera);
        return raycaster.intersectObjects(interactiveObjects);
      };

      const handleMouseDown = (e) => {
        isDragging = true;
        prevMouse = { x: e.clientX, y: e.clientY };
      };

      const handleMouseMove = (e) => {
        if (isDragging) {
          const dx = e.clientX - prevMouse.x;
          const dy = e.clientY - prevMouse.y;
          rotY += dx * 0.01;
          cameraY = Math.max(2.5, Math.min(8, cameraY - dy * 0.02));
          prevMouse = { x: e.clientX, y: e.clientY };
        } else {
          const hits = getIntersection(e);
          if (hits.length > 0) {
            setHoveredPillar(hits[0].object.userData);
            renderer.domElement.style.cursor = 'pointer';
          } else {
            setHoveredPillar(null);
            renderer.domElement.style.cursor = 'grab';
          }
        }
      };

      const handleMouseUp = () => { isDragging = false; };

      renderer.domElement.addEventListener('mousedown', handleMouseDown);
      renderer.domElement.addEventListener('mousemove', handleMouseMove);
      renderer.domElement.addEventListener('mouseup', handleMouseUp);

      const animate = () => {
        animId = requestAnimationFrame(animate);
        if (!isDragging) {
          rotY += 0.0018;
        }
        root.rotation.y = rotY;
        camera.position.y = cameraY;
        camera.lookAt(0, 1.2, 0);
        renderer.render(scene, camera);
      };
      animate();

      const handleResize = () => {
        if (!mount || !renderer) return;
        const nw = mount.clientWidth;
        const nh = mount.clientHeight;
        renderer.setSize(nw, nh);
        camera.aspect = nw / nh;
        camera.updateProjectionMatrix();
      };
      window.addEventListener('resize', handleResize);

      return () => {
        cancelAnimationFrame(animId);
        window.removeEventListener('resize', handleResize);
        if (mount && renderer.domElement.parentNode === mount) {
          mount.removeChild(renderer.domElement);
        }
        renderer.dispose();
      };
    }).catch(console.error);
  }, [open, inProgress, resolved, isDark]);

  return (
    <div
      className="no-cursor-glow"
      data-no-glow="true"
      style={{ position: 'relative', width: '100%', height: '100%', minHeight: '260px' }}
    >
      <div ref={mountRef} style={{ width: '100%', height: '100%', minHeight: '260px' }} />

      {/* Floating Status Tooltip */}
      <div
        style={{
          position: 'absolute',
          top: '10px',
          left: '10px',
          background: 'var(--bg-surface)',
          padding: '6px 12px',
          borderRadius: 'var(--radius-sm)',
          border: '1px solid var(--border)',
          pointerEvents: 'none',
          fontSize: '12px',
        }}
      >
        <div className="label">3D Status Monoliths</div>
        {hoveredPillar ? (
          <div>
            <span style={{ fontWeight: 600, color: hoveredPillar.color }}>{hoveredPillar.name}</span>
            <span style={{ marginLeft: '6px', color: 'var(--text-primary)', fontWeight: 600 }}>
              {hoveredPillar.count} ({hoveredPillar.percentage}%)
            </span>
            <div className="meta" style={{ marginTop: '2px' }}>{hoveredPillar.desc}</div>
          </div>
        ) : (
          <div style={{ color: 'var(--text-secondary)' }}>Hover pillars to inspect live status counts</div>
        )}
      </div>

      {/* Bottom Labels */}
      <div
        style={{
          position: 'absolute',
          bottom: '8px',
          left: '10px',
          right: '10px',
          display: 'flex',
          justifyContent: 'space-around',
          pointerEvents: 'none',
          fontSize: '11px',
          fontWeight: 600,
        }}
      >
        <span style={{ color: 'var(--status-open)' }}>Open ({open})</span>
        <span style={{ color: 'var(--status-progress)' }}>In Progress ({inProgress})</span>
        <span style={{ color: 'var(--status-resolved)' }}>Resolved ({resolved})</span>
      </div>
    </div>
  );
}
