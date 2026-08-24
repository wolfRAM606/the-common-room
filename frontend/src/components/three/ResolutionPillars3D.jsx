import { useEffect, useRef, useState } from 'react';
import { useTheme } from '../../context/ThemeContext';

/**
 * ResolutionPillars3D — 3D Column Infographic for Category Resolution Benchmarks
 *
 * Renders 3D architectural pillars whose heights correspond to turnaround days.
 */
export default function ResolutionPillars3D({ data = [] }) {
  const mountRef = useRef(null);
  const { isDark } = useTheme();
  const [selectedPillar, setSelectedPillar] = useState(null);

  useEffect(() => {
    let renderer, scene, camera, animId;
    let rotation = 0.4;
    const interactiveObjects = [];

    import('three').then((THREE) => {
      const mount = mountRef.current;
      if (!mount) return;

      const W = mount.clientWidth || 600;
      const H = mount.clientHeight || 280;

      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(W, H);
      renderer.setClearColor(0x000000, 0);
      mount.innerHTML = '';
      mount.appendChild(renderer.domElement);

      scene = new THREE.Scene();

      camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 100);
      camera.position.set(0, 7, 9);
      camera.lookAt(0, 1.5, 0);

      // Light
      const ambient = new THREE.AmbientLight(isDark ? 0x999999 : 0xffffff, 1.0);
      scene.add(ambient);
      const dirLight = new THREE.DirectionalLight(0xfff8f0, 1.2);
      dirLight.position.set(5, 10, 8);
      scene.add(dirLight);

      const root = new THREE.Group();

      // Base plate
      const baseGeo = new THREE.BoxGeometry(10, 0.2, 5);
      const baseMat = new THREE.MeshStandardMaterial({
        color: isDark ? 0x1a1918 : 0xe6e1d8,
        roughness: 0.7,
      });
      const base = new THREE.Mesh(baseGeo, baseMat);
      base.position.y = -0.1;
      root.add(base);

      // Render up to 7 categories
      const displayData = data.slice(0, 7);
      const count = displayData.length;
      const spacing = count > 1 ? 7.5 / count : 1.5;

      displayData.forEach((item, idx) => {
        const height = Math.max(0.5, Math.min(4.5, item.avgDays * 0.75));
        const px = (idx - (count - 1) / 2) * spacing;

        const isSlow = item.avgDays > 4;
        const colGeo = new THREE.CylinderGeometry(0.38, 0.38, height, 16);
        const colMat = new THREE.MeshStandardMaterial({
          color: isSlow ? (isDark ? 0xf07160 : 0xb5503a) : (isDark ? 0x74ba86 : 0x4a7a55),
          roughness: 0.3,
          metalness: 0.1,
        });

        const pillar = new THREE.Mesh(colGeo, colMat);
        pillar.position.set(px, height / 2, 0);
        pillar.userData = { ...item };
        root.add(pillar);
        interactiveObjects.push(pillar);

        // Cap ornament
        const capGeo = new THREE.BoxGeometry(0.9, 0.1, 0.9);
        const capMat = new THREE.MeshStandardMaterial({ color: isDark ? 0x3e3a35 : 0xc8bfb0 });
        const cap = new THREE.Mesh(capGeo, capMat);
        cap.position.set(px, height + 0.05, 0);
        root.add(cap);
      });

      scene.add(root);

      // Raycasting
      const raycaster = new THREE.Raycaster();
      const mouse = new THREE.Vector2();

      const onMouseMove = (e) => {
        const rect = renderer.domElement.getBoundingClientRect();
        mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(mouse, camera);
        const hits = raycaster.intersectObjects(interactiveObjects);
        if (hits.length > 0) {
          setSelectedPillar(hits[0].object.userData);
          renderer.domElement.style.cursor = 'pointer';
        } else {
          setSelectedPillar(null);
          renderer.domElement.style.cursor = 'default';
        }
      };

      renderer.domElement.addEventListener('mousemove', onMouseMove);

      const animate = () => {
        animId = requestAnimationFrame(animate);
        rotation += 0.0025;
        root.rotation.y = Math.sin(rotation * 0.5) * 0.25; // Gentle rhythmic sway
        renderer.render(scene, camera);
      };
      animate();

      const onResize = () => {
        if (!mount || !renderer) return;
        const nw = mount.clientWidth;
        const nh = mount.clientHeight;
        renderer.setSize(nw, nh);
        camera.aspect = nw / nh;
        camera.updateProjectionMatrix();
      };
      window.addEventListener('resize', onResize);

      return () => {
        cancelAnimationFrame(animId);
        window.removeEventListener('resize', onResize);
        if (mount && renderer.domElement.parentNode === mount) {
          mount.removeChild(renderer.domElement);
        }
        renderer.dispose();
      };
    }).catch(console.error);
  }, [isDark, data.length]);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', minHeight: '260px' }}>
      <div ref={mountRef} style={{ width: '100%', height: '100%', minHeight: '260px' }} />

      {/* Floating detail tag */}
      {selectedPillar && (
        <div
          style={{
            position: 'absolute',
            top: '12px',
            right: '12px',
            background: 'var(--bg-nav)',
            color: 'var(--text-on-dark)',
            padding: '8px 12px',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-dark)',
            fontSize: '12px',
            pointerEvents: 'none',
            zIndex: 10,
          }}
        >
          <div style={{ fontWeight: 600, color: 'var(--accent)' }}>{selectedPillar.category}</div>
          <div>Avg. Turnaround: <strong>{selectedPillar.avgDays} days</strong></div>
          <div style={{ opacity: 0.75 }}>Resolved Cases: {selectedPillar.count}</div>
        </div>
      )}
    </div>
  );
}
