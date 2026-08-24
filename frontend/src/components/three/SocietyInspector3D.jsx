import { useEffect, useRef, useState } from 'react';
import { useTheme } from '../../context/ThemeContext';

/**
 * SocietyInspector3D — Interactive 3D Architectural Model & Zone Inspector
 *
 * Allows users to inspect society maintenance zones (Elevator, Water Tank, Electrical, Parking, Security, Floors)
 * in real-time 3D with interactive hover highlights, category associations, and live counts.
 */
export default function SocietyInspector3D({
  activeZone = null,
  onSelectZone = () => {},
  complaints = [],
}) {
  const mountRef = useRef(null);
  const { isDark } = useTheme();
  const [hoveredZone, setHoveredZone] = useState(null);

  // Group complaints by zone/category
  const zoneCounts = {
    'Water Tank': complaints.filter(c => c.category === 'Water Supply' || c.category === 'Plumbing').length,
    'Elevator Core': complaints.filter(c => c.category === 'Lift / Elevator').length,
    'Electrical Bay': complaints.filter(c => c.category === 'Electrical').length,
    'Security Gate': complaints.filter(c => c.category === 'Security').length,
    'Parking Area': complaints.filter(c => c.category === 'Parking').length,
    'Common Lounge': complaints.filter(c => c.category === 'Common Area' || c.category === 'Internet / Network' || c.category === 'Cleaning').length,
  };

  useEffect(() => {
    let renderer, scene, camera, animId;
    let isDragging = false;
    let previousMousePosition = { x: 0, y: 0 };
    let rotationAngle = 0.6;
    let cameraY = 6;
    let targetZoom = 12;

    const interactiveObjects = [];

    import('three').then((THREE) => {
      const mount = mountRef.current;
      if (!mount) return;

      const W = mount.clientWidth || 600;
      const H = mount.clientHeight || 380;

      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(W, H);
      renderer.setClearColor(0x000000, 0);
      mount.innerHTML = '';
      mount.appendChild(renderer.domElement);

      scene = new THREE.Scene();

      // Camera
      camera = new THREE.PerspectiveCamera(45, W / H, 0.1, 100);
      camera.position.set(11, 8, 11);
      camera.lookAt(0, 2.5, 0);

      // Lighting
      const ambientLight = new THREE.AmbientLight(isDark ? 0x999999 : 0xffffff, isDark ? 0.9 : 1.1);
      scene.add(ambientLight);

      const mainLight = new THREE.DirectionalLight(0xfff5ea, isDark ? 1.0 : 1.2);
      mainLight.position.set(12, 18, 10);
      scene.add(mainLight);

      const fillLight = new THREE.DirectionalLight(isDark ? 0x445566 : 0xd8d2c8, 0.6);
      fillLight.position.set(-10, 6, -8);
      scene.add(fillLight);

      // Theme Colors
      const matBase = new THREE.MeshStandardMaterial({
        color: isDark ? 0x242220 : 0xdad3c7,
        roughness: 0.6,
      });
      const matFloor = new THREE.MeshStandardMaterial({
        color: isDark ? 0x1a1918 : 0xe8e2d8,
        roughness: 0.5,
      });
      const matAccent = new THREE.MeshStandardMaterial({
        color: isDark ? 0xd9654c : 0xb5503a,
        roughness: 0.3,
        metalness: 0.1,
      });
      const matActive = new THREE.MeshStandardMaterial({
        color: isDark ? 0xf07160 : 0xc84832,
        roughness: 0.2,
      });
      const matGlass = new THREE.MeshStandardMaterial({
        color: isDark ? 0x3d6b8f : 0x7aaac8,
        roughness: 0.1,
        metalness: 0.3,
        transparent: true,
        opacity: 0.75,
      });
      const matGround = new THREE.MeshStandardMaterial({
        color: isDark ? 0x141312 : 0xdfd9cf,
        roughness: 0.8,
      });

      const rootGroup = new THREE.Group();

      // ─── 1. Main Ground Platform ──────────────────────────────────────────
      const groundGeo = new THREE.BoxGeometry(14, 0.4, 12);
      const groundMesh = new THREE.Mesh(groundGeo, matGround);
      groundMesh.position.y = -0.2;
      rootGroup.add(groundMesh);

      // ─── 2. Residential Tower (8 Floors) ──────────────────────────────────
      const towerFloors = 7;
      const floorH = 0.65;
      const towerW = 3.6;
      const towerD = 3.2;

      for (let f = 0; f < towerFloors; f++) {
        const fy = f * (floorH + 0.08);
        const slabGeo = new THREE.BoxGeometry(towerW, floorH, towerD);
        const slab = new THREE.Mesh(slabGeo, f === 3 ? matAccent : matBase);
        slab.position.set(-1.5, fy + floorH / 2, 0);
        slab.userData = { zone: `Floor ${f + 1}`, type: 'floor' };
        rootGroup.add(slab);
        interactiveObjects.push(slab);

        // Windows
        for (let w = 0; w < 3; w++) {
          const winGeo = new THREE.BoxGeometry(0.5, 0.35, 0.05);
          const win = new THREE.Mesh(winGeo, matGlass);
          win.position.set(-1.5 + (w - 1) * 1.0, fy + floorH / 2, towerD / 2 + 0.03);
          rootGroup.add(win);
        }
      }

      // ─── 3. Rooftop Water Tank (Clickable) ────────────────────────────────
      const tankGeo = new THREE.CylinderGeometry(0.8, 0.8, 0.9, 16);
      const tankMesh = new THREE.Mesh(tankGeo, zoneCounts['Water Tank'] > 0 ? matActive : matBase);
      tankMesh.position.set(-2.0, towerFloors * (floorH + 0.08) + 0.5, 0);
      tankMesh.userData = { zone: 'Water Tank', category: 'Water Supply' };
      rootGroup.add(tankMesh);
      interactiveObjects.push(tankMesh);

      // ─── 4. Elevator Core / Shaft (Clickable) ─────────────────────────────
      const elevatorGeo = new THREE.BoxGeometry(1.2, towerFloors * (floorH + 0.08) + 0.8, 1.4);
      const elevatorMesh = new THREE.Mesh(elevatorGeo, zoneCounts['Elevator Core'] > 0 ? matActive : matAccent);
      elevatorMesh.position.set(0.9, (towerFloors * (floorH + 0.08)) / 2, 0);
      elevatorMesh.userData = { zone: 'Elevator Core', category: 'Lift / Elevator' };
      rootGroup.add(elevatorMesh);
      interactiveObjects.push(elevatorMesh);

      // ─── 5. Electrical & Power Room (Clickable) ───────────────────────────
      const elecGeo = new THREE.BoxGeometry(2.0, 1.2, 2.0);
      const elecMesh = new THREE.Mesh(elecGeo, zoneCounts['Electrical Bay'] > 0 ? matActive : matBase);
      elecMesh.position.set(3.2, 0.6, -2.5);
      elecMesh.userData = { zone: 'Electrical Bay', category: 'Electrical' };
      rootGroup.add(elecMesh);
      interactiveObjects.push(elecMesh);

      // ─── 6. Security Gate & Intercom (Clickable) ──────────────────────────
      const gateGeo = new THREE.BoxGeometry(2.4, 1.4, 0.8);
      const gateMesh = new THREE.Mesh(gateGeo, zoneCounts['Security Gate'] > 0 ? matActive : matBase);
      gateMesh.position.set(1.5, 0.7, 3.8);
      gateMesh.userData = { zone: 'Security Gate', category: 'Security' };
      rootGroup.add(gateMesh);
      interactiveObjects.push(gateMesh);

      // ─── 7. Parking Area (Clickable) ──────────────────────────────────────
      const parkGeo = new THREE.BoxGeometry(4.2, 0.25, 3.5);
      const parkMesh = new THREE.Mesh(parkGeo, zoneCounts['Parking Area'] > 0 ? matActive : matFloor);
      parkMesh.position.set(3.6, 0.12, 1.0);
      parkMesh.userData = { zone: 'Parking Area', category: 'Parking' };
      rootGroup.add(parkMesh);
      interactiveObjects.push(parkMesh);

      scene.add(rootGroup);

      // Raycasting for Mouse Interaction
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
        previousMousePosition = { x: e.clientX, y: e.clientY };
      };

      const handleMouseMove = (e) => {
        if (isDragging) {
          const deltaX = e.clientX - previousMousePosition.x;
          const deltaY = e.clientY - previousMousePosition.y;
          rotationAngle += deltaX * 0.008;
          cameraY = Math.max(3, Math.min(14, cameraY - deltaY * 0.02));
          previousMousePosition = { x: e.clientX, y: e.clientY };
        } else {
          const hits = getIntersection(e);
          if (hits.length > 0) {
            const obj = hits[0].object;
            const zoneName = obj.userData?.zone;
            setHoveredZone(zoneName);
            renderer.domElement.style.cursor = 'pointer';
          } else {
            setHoveredZone(null);
            renderer.domElement.style.cursor = 'grab';
          }
        }
      };

      const handleMouseUp = (e) => {
        if (isDragging) {
          isDragging = false;
        }
      };

      const handleClick = (e) => {
        const hits = getIntersection(e);
        if (hits.length > 0) {
          const obj = hits[0].object;
          const zoneName = obj.userData?.zone;
          onSelectZone(zoneName);
        }
      };

      renderer.domElement.addEventListener('mousedown', handleMouseDown);
      renderer.domElement.addEventListener('mousemove', handleMouseMove);
      renderer.domElement.addEventListener('mouseup', handleMouseUp);
      renderer.domElement.addEventListener('click', handleClick);

      // Animation Loop
      const animate = () => {
        animId = requestAnimationFrame(animate);
        if (!isDragging) {
          rotationAngle += 0.002; // Subtle ambient spin
        }
        rootGroup.rotation.y = rotationAngle;
        camera.position.y = cameraY;
        camera.lookAt(0, 2.5, 0);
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
  }, [isDark, complaints.length]);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', minHeight: '340px' }}>
      {/* 3D Canvas Mount */}
      <div ref={mountRef} style={{ width: '100%', height: '100%', minHeight: '340px' }} />

      {/* Floating Info Overlay */}
      <div
        style={{
          position: 'absolute',
          top: '12px',
          left: '12px',
          background: 'var(--bg-surface)',
          padding: '8px 14px',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border)',
          pointerEvents: 'none',
          boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
          fontSize: '13px',
        }}
      >
        <div className="label" style={{ marginBottom: '2px' }}>Interactive 3D Society Model</div>
        <div style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
          {hoveredZone ? `Hovering: ${hoveredZone}` : 'Drag to rotate · Click zones to inspect'}
        </div>
        {hoveredZone && zoneCounts[hoveredZone] !== undefined && (
          <div className="meta" style={{ marginTop: '2px', color: 'var(--accent)' }}>
            {zoneCounts[hoveredZone]} active complaint{zoneCounts[hoveredZone] !== 1 ? 's' : ''} in this area
          </div>
        )}
      </div>

      {/* Quick Zone Legend / Selector */}
      <div
        style={{
          position: 'absolute',
          bottom: '12px',
          left: '12px',
          right: '12px',
          display: 'flex',
          gap: '6px',
          flexWrap: 'wrap',
          justifyContent: 'center',
          pointerEvents: 'all',
        }}
      >
        {Object.entries(zoneCounts).map(([zone, count]) => (
          <button
            key={zone}
            onClick={() => onSelectZone(zone)}
            className={`btn btn--sm ${activeZone === zone ? 'btn--primary' : 'btn--secondary'}`}
            style={{ fontSize: '11px', padding: '4px 8px', borderRadius: 'var(--radius-xs)' }}
          >
            {zone} {count > 0 && <span style={{ opacity: 0.85 }}>({count})</span>}
          </button>
        ))}
      </div>
    </div>
  );
}
