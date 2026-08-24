import { useEffect, useRef, useState } from 'react';
import { useTheme } from '../../context/ThemeContext';

/**
 * CategoryVolume3D — 3D Infographic Translation of Volume by Category
 *
 * Renders an architectural 3D podium/skyline where each category is represented
 * by an extruded 3D column proportional to its complaint volume.
 */
export default function CategoryVolume3D({
  categoryBreakdown = [],
}) {
  const mountRef = useRef(null);
  const { isDark } = useTheme();
  const [hoveredCategory, setHoveredCategory] = useState(null);

  // Take top 6 categories
  const categories = categoryBreakdown.slice(0, 6);
  const maxCount = Math.max(...categories.map(c => c.count), 1);
  const totalVolume = categories.reduce((sum, c) => sum + c.count, 0) || 1;

  useEffect(() => {
    let renderer, scene, camera, animId;
    let isDragging = false;
    let prevMouse = { x: 0, y: 0 };
    let rotY = 0.5;
    let cameraY = 5.2;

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
      camera.position.set(7.5, cameraY, 8.0);
      camera.lookAt(0, 1.2, 0);

      // Lighting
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
      const baseGeo = new THREE.BoxGeometry(9.0, 0.2, 3.8);
      const baseMat = new THREE.MeshStandardMaterial({
        color: isDark ? 0x1f1d1b : 0xd8d1c5,
        roughness: 0.8,
      });
      const base = new THREE.Mesh(baseGeo, baseMat);
      base.position.y = -0.1;
      root.add(base);

      // Color Palette for Category Columns
      const colorPalette = isDark
        ? [0xd9654c, 0xc0563e, 0x5b93d6, 0x4a7fc1, 0x5fa87d, 0x8c7e6d]
        : [0xb5503a, 0xa34430, 0x3d6b8f, 0x335977, 0x4a7a55, 0x7a6d5d];

      const count = categories.length || 1;
      const startX = -((count - 1) * 1.3) / 2;

      categories.forEach((cat, idx) => {
        const height = Math.max(0.4, (cat.count / maxCount) * 2.6);
        const posX = startX + idx * 1.3;

        const colGeo = new THREE.BoxGeometry(0.95, height, 0.95);
        const colMat = new THREE.MeshStandardMaterial({
          color: colorPalette[idx % colorPalette.length],
          roughness: 0.4,
          metalness: 0.1,
        });

        const column = new THREE.Mesh(colGeo, colMat);
        column.position.set(posX, height / 2, 0);
        column.userData = {
          category: cat.category,
          count: cat.count,
          percentage: Math.round((cat.count / totalVolume) * 100),
          color: `#${colorPalette[idx % colorPalette.length].toString(16).padStart(6, '0')}`,
        };
        root.add(column);
        interactiveObjects.push(column);

        // Top Cap Marker
        const capGeo = new THREE.BoxGeometry(1.02, 0.06, 1.02);
        const capMat = new THREE.MeshStandardMaterial({
          color: isDark ? 0xffffff : 0x22201e,
          roughness: 0.3,
        });
        const cap = new THREE.Mesh(capGeo, capMat);
        cap.position.set(posX, height + 0.03, 0);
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
            setHoveredCategory(hits[0].object.userData);
            renderer.domElement.style.cursor = 'pointer';
          } else {
            setHoveredCategory(null);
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
  }, [categoryBreakdown, isDark]);

  return (
    <div
      className="no-cursor-glow"
      data-no-glow="true"
      style={{ position: 'relative', width: '100%', height: '100%', minHeight: '260px' }}
    >
      <div ref={mountRef} style={{ width: '100%', height: '100%', minHeight: '260px' }} />

      {/* Floating Tooltip */}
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
        <div className="label">3D Category Volume Skyline</div>
        {hoveredCategory ? (
          <div>
            <span style={{ fontWeight: 600, color: hoveredCategory.color }}>{hoveredCategory.category}</span>
            <span style={{ marginLeft: '6px', color: 'var(--text-primary)', fontWeight: 600 }}>
              {hoveredCategory.count} tickets ({hoveredCategory.percentage}%)
            </span>
          </div>
        ) : (
          <div style={{ color: 'var(--text-secondary)' }}>Hover towers to inspect volume breakdown</div>
        )}
      </div>

      {/* Quick Category Legend */}
      <div
        style={{
          position: 'absolute',
          bottom: '8px',
          left: '10px',
          right: '10px',
          display: 'flex',
          justifyContent: 'center',
          gap: '10px',
          flexWrap: 'wrap',
          pointerEvents: 'none',
          fontSize: '11px',
          color: 'var(--text-muted)',
        }}
      >
        {categories.slice(0, 4).map((c) => (
          <span key={c.category} style={{ whiteSpace: 'nowrap' }}>
            {c.category}: <strong>{c.count}</strong>
          </span>
        ))}
      </div>
    </div>
  );
}
