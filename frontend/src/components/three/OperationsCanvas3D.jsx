import { useEffect, useRef, useState } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { sounds } from '../../utils/soundEffects';

/**
 * OperationsCanvas3D — Gamified 3D Operations Sandbox
 * Features:
 *  - Day/Night lighting switcher with window glow
 *  - X-Ray Infrastructure mode (reveals internal pipes and cables in 3D)
 *  - Interactive floor-by-floor click zoom & incident beacons
 *  - Atmospheric drifting dust particles
 */
export default function OperationsCanvas3D({
  complaints = [],
  onSelectFloor = () => {},
}) {
  const mountRef = useRef(null);
  const { isDark } = useTheme();
  const [nightMode, setNightMode] = useState(isDark);
  const [xrayMode, setXrayMode] = useState(false);
  const [focusedFloor, setFocusedFloor] = useState(null);
  const [activeZoneCount, setActiveZoneCount] = useState(0);

  useEffect(() => {
    setNightMode(isDark);
  }, [isDark]);

  useEffect(() => {
    let renderer, scene, camera, animId;
    let isDragging = false;
    let prevMouse = { x: 0, y: 0 };
    let rotY = 0.5;
    let targetCameraY = 5.5;
    let currentCameraY = 5.5;
    let targetZoom = 11;
    let currentZoom = 11;

    const interactiveObjects = [];

    import('three').then((THREE) => {
      const mount = mountRef.current;
      if (!mount) return;

      const W = mount.clientWidth || 700;
      const H = mount.clientHeight || 360;

      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(W, H);
      renderer.setClearColor(0x000000, 0);
      mount.innerHTML = '';
      mount.appendChild(renderer.domElement);

      scene = new THREE.Scene();

      // Camera
      camera = new THREE.PerspectiveCamera(45, W / H, 0.1, 100);
      camera.position.set(currentZoom, currentCameraY, currentZoom);
      camera.lookAt(0, 2, 0);

      // Dynamic Lights
      const ambientLight = new THREE.AmbientLight(
        nightMode ? 0x223344 : 0xffffff,
        nightMode ? 0.7 : 1.1
      );
      scene.add(ambientLight);

      const sunLight = new THREE.DirectionalLight(
        nightMode ? 0x7799bb : 0xffeedd,
        nightMode ? 0.4 : 1.3
      );
      sunLight.position.set(10, 16, 8);
      scene.add(sunLight);

      const groundLight = new THREE.DirectionalLight(nightMode ? 0x332211 : 0xd8d2c8, 0.4);
      groundLight.position.set(-8, -2, -8);
      scene.add(groundLight);

      // Materials
      const matBase = new THREE.MeshStandardMaterial({
        color: nightMode ? 0x1e1c1a : (xrayMode ? 0x2c2926 : 0xd8d2c8),
        roughness: 0.5,
        wireframe: xrayMode,
        transparent: xrayMode,
        opacity: xrayMode ? 0.35 : 1,
      });

      const matWindow = new THREE.MeshBasicMaterial({
        color: nightMode ? 0xffb84d : 0x7aaac8,
        transparent: true,
        opacity: nightMode ? 0.9 : 0.7,
      });

      const matPipes = new THREE.MeshBasicMaterial({
        color: 0x38bdf8, // Cyan plumbing
        wireframe: true,
      });

      const matWires = new THREE.MeshBasicMaterial({
        color: 0xf59e0b, // Amber electrical
        wireframe: true,
      });

      const matGround = new THREE.MeshStandardMaterial({
        color: nightMode ? 0x100f0e : 0xe6e1d8,
        roughness: 0.8,
      });

      const root = new THREE.Group();

      // ─── 1. Base Ground Platform ──────────────────────────────────────────
      const groundGeo = new THREE.BoxGeometry(13, 0.3, 11);
      const ground = new THREE.Mesh(groundGeo, matGround);
      ground.position.y = -0.15;
      root.add(ground);

      // ─── 2. Tower Structure (6 Floors) ────────────────────────────────────
      const floorsCount = 6;
      const floorHeight = 0.7;
      const towerWidth = 4.0;
      const towerDepth = 3.2;

      for (let f = 0; f < floorsCount; f++) {
        const fy = f * (floorHeight + 0.08);

        // Floor Slab
        const slabGeo = new THREE.BoxGeometry(towerWidth, floorHeight, towerDepth);
        const slab = new THREE.Mesh(slabGeo, matBase);
        slab.position.set(0, fy + floorHeight / 2, 0);
        slab.userData = { floorNumber: f + 1 };
        root.add(slab);
        interactiveObjects.push(slab);

        // Windows (Front & Back)
        for (let w = 0; w < 4; w++) {
          const wx = (w - 1.5) * 0.9;
          const winGeo = new THREE.BoxGeometry(0.45, 0.35, 0.04);
          const winFront = new THREE.Mesh(winGeo, matWindow);
          winFront.position.set(wx, fy + floorHeight / 2, towerDepth / 2 + 0.02);
          root.add(winFront);

          const winBack = new THREE.Mesh(winGeo, matWindow);
          winBack.position.set(wx, fy + floorHeight / 2, -towerDepth / 2 - 0.02);
          root.add(winBack);
        }

        // ─── X-Ray Infrastructure (Plumbing + Electrical inside walls) ──────
        if (xrayMode) {
          // Plumbing pipe running vertically
          const pipeGeo = new THREE.CylinderGeometry(0.06, 0.06, floorHeight, 8);
          const pipe = new THREE.Mesh(pipeGeo, matPipes);
          pipe.position.set(-1.2, fy + floorHeight / 2, 0.8);
          root.add(pipe);

          // Electrical line running across
          const wireGeo = new THREE.BoxGeometry(towerWidth - 0.6, 0.03, 0.03);
          const wire = new THREE.Mesh(wireGeo, matWires);
          wire.position.set(0, fy + floorHeight - 0.1, 0);
          root.add(wire);
        }
      }

      // ─── 3. Rooftop Water Facility ────────────────────────────────────────
      const tankGeo = new THREE.CylinderGeometry(0.75, 0.75, 0.8, 16);
      const tankMat = new THREE.MeshStandardMaterial({ color: nightMode ? 0x2a2826 : 0xb5503a });
      const tank = new THREE.Mesh(tankGeo, tankMat);
      tank.position.set(-1.0, floorsCount * (floorHeight + 0.08) + 0.4, 0);
      root.add(tank);

      // ─── 4. Pulsing Incident Markers (Simulated Live Alerts) ───────────────
      const beaconGeo = new THREE.SphereGeometry(0.18, 16, 16);
      const beaconMat = new THREE.MeshBasicMaterial({ color: 0xd9654c });
      const beacon = new THREE.Mesh(beaconGeo, beaconMat);
      beacon.position.set(1.2, 3 * (floorHeight + 0.08) + 0.35, towerDepth / 2 + 0.15);
      root.add(beacon);

      // ─── 5. Drifting Particle Atmosphere ──────────────────────────────────
      const particleCount = 60;
      const particleGeo = new THREE.BufferGeometry();
      const particlePositions = new Float32Array(particleCount * 3);

      for (let i = 0; i < particleCount * 3; i += 3) {
        particlePositions[i] = (Math.random() - 0.5) * 16;
        particlePositions[i + 1] = Math.random() * 8;
        particlePositions[i + 2] = (Math.random() - 0.5) * 16;
      }
      particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));

      const particleMat = new THREE.PointsMaterial({
        color: nightMode ? 0xffddaa : 0x8c867e,
        size: 0.08,
        transparent: true,
        opacity: 0.6,
      });
      const particles = new THREE.Points(particleGeo, particleMat);
      root.add(particles);

      scene.add(root);

      // Raycasting
      const raycaster = new THREE.Raycaster();
      const mouse = new THREE.Vector2();

      const onMouseDown = (e) => {
        isDragging = true;
        prevMouse = { x: e.clientX, y: e.clientY };
      };

      const onMouseMove = (e) => {
        if (isDragging) {
          const dx = e.clientX - prevMouse.x;
          const dy = e.clientY - prevMouse.y;
          rotY += dx * 0.008;
          targetCameraY = Math.max(2, Math.min(12, targetCameraY - dy * 0.02));
          prevMouse = { x: e.clientX, y: e.clientY };
        } else {
          const rect = renderer.domElement.getBoundingClientRect();
          mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
          raycaster.setFromCamera(mouse, camera);
          const hits = raycaster.intersectObjects(interactiveObjects);
          if (hits.length > 0) {
            renderer.domElement.style.cursor = 'pointer';
          } else {
            renderer.domElement.style.cursor = 'grab';
          }
        }
      };

      const onMouseUp = () => { isDragging = false; };

      const onClick = (e) => {
        const rect = renderer.domElement.getBoundingClientRect();
        mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(mouse, camera);
        const hits = raycaster.intersectObjects(interactiveObjects);
        if (hits.length > 0) {
          const floorNum = hits[0].object.userData?.floorNumber;
          setFocusedFloor(floorNum);
          onSelectFloor(floorNum);
          sounds.playClick();
        }
      };

      renderer.domElement.addEventListener('mousedown', onMouseDown);
      renderer.domElement.addEventListener('mousemove', onMouseMove);
      renderer.domElement.addEventListener('mouseup', onMouseUp);
      renderer.domElement.addEventListener('click', onClick);

      // Animation Loop
      let time = 0;
      const animate = () => {
        animId = requestAnimationFrame(animate);
        time += 0.02;

        if (!isDragging) {
          rotY += 0.002;
        }

        // Smooth camera interpolation
        currentCameraY += (targetCameraY - currentCameraY) * 0.08;
        currentZoom += (targetZoom - currentZoom) * 0.08;

        root.rotation.y = rotY;
        camera.position.set(
          Math.sin(0.4) * currentZoom,
          currentCameraY,
          Math.cos(0.4) * currentZoom
        );
        camera.lookAt(0, 2.2, 0);

        // Beacon pulsing scale
        const beaconScale = 1 + Math.sin(time * 3) * 0.25;
        beacon.scale.set(beaconScale, beaconScale, beaconScale);

        // Particle subtle drift
        particles.rotation.y += 0.0005;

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
  }, [nightMode, xrayMode, complaints.length]);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', minHeight: '360px' }}>
      <div ref={mountRef} style={{ width: '100%', height: '100%', minHeight: '360px' }} />

      {/* Gamified 3D Sandbox Controls */}
      <div
        style={{
          position: 'absolute',
          top: '12px',
          right: '12px',
          display: 'flex',
          gap: '6px',
          zIndex: 10,
        }}
      >
        <button
          className={`btn btn--sm ${nightMode ? 'btn--primary' : 'btn--secondary'}`}
          onClick={() => {
            setNightMode(!nightMode);
            sounds.playClick();
          }}
          title="Toggle 3D Day/Night Lighting"
        >
          {nightMode ? '🌙 Night Illumination' : '☀️ Daylight Scene'}
        </button>

        <button
          className={`btn btn--sm ${xrayMode ? 'btn--primary' : 'btn--secondary'}`}
          onClick={() => {
            setXrayMode(!xrayMode);
            sounds.playClick();
          }}
          title="Toggle Infrastructure X-Ray Mode"
        >
          {xrayMode ? '🔬 Wireframe X-Ray ON' : '🏢 Solid Facade'}
        </button>
      </div>

      {/* Floor Focus Status */}
      <div
        style={{
          position: 'absolute',
          bottom: '12px',
          left: '12px',
          background: 'var(--bg-surface)',
          padding: '8px 12px',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border)',
          fontSize: '12px',
          pointerEvents: 'none',
        }}
      >
        <div className="label">3D Interactive Tower</div>
        <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
          {focusedFloor ? `Inspecting Floor ${focusedFloor}` : 'Click any floor slab to focus · Drag to rotate'}
        </div>
      </div>
    </div>
  );
}
