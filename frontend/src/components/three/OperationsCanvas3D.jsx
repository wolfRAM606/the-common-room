import { useEffect, useRef, useState } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { sounds } from '../../utils/soundEffects';

/**
 * OperationsCanvas3D — Architectural 3D Residential Campus & Operations Sandbox
 *
 * Includes:
 *  - Rich community landscape: grass lawn, walking pathways, stylized trees, benches, perimeter hedges, driveway
 *  - Soft, balanced day & twilight night lighting (warm golden window glow, soft lantern ambient)
 *  - X-Ray infrastructure wireframe toggle
 *  - Interactive floor-by-floor inspection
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

  useEffect(() => {
    setNightMode(isDark);
  }, [isDark]);

  useEffect(() => {
    let renderer, scene, camera, animId;
    let isDragging = false;
    let prevMouse = { x: 0, y: 0 };
    let rotY = 0.55;
    let targetCameraY = 6.2;
    let currentCameraY = 6.2;
    let targetZoom = 13.5;
    let currentZoom = 13.5;

    const interactiveObjects = [];

    import('three').then((THREE) => {
      const mount = mountRef.current;
      if (!mount) return;

      const W = mount.clientWidth || 700;
      const H = mount.clientHeight || 380;

      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(W, H);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      mount.innerHTML = '';
      mount.appendChild(renderer.domElement);

      scene = new THREE.Scene();

      // Soft architectural fog to blend horizon gracefully (no harsh void)
      const fogColor = nightMode ? (isDark ? 0x14181f : 0x1c232d) : (isDark ? 0x1e1c1a : 0xede8df);
      scene.fog = new THREE.FogExp2(fogColor, 0.028);

      // Camera
      camera = new THREE.PerspectiveCamera(42, W / H, 0.1, 100);
      camera.position.set(currentZoom, currentCameraY, currentZoom);
      camera.lookAt(0, 2.2, 0);

      // ─── Balanced, Soft Lighting (No harsh black or pure white) ───────────
      const ambientLight = new THREE.AmbientLight(
        nightMode ? 0x334455 : 0xf2ece1,
        nightMode ? 0.9 : 1.15
      );
      scene.add(ambientLight);

      const mainLight = new THREE.DirectionalLight(
        nightMode ? 0x6688aa : 0xfff2e0,
        nightMode ? 0.5 : 1.1
      );
      mainLight.position.set(12, 16, 9);
      mainLight.castShadow = true;
      mainLight.shadow.mapSize.width = 1024;
      mainLight.shadow.mapSize.height = 1024;
      scene.add(mainLight);

      const fillLight = new THREE.DirectionalLight(
        nightMode ? 0x223344 : 0xe0d6c8,
        0.5
      );
      fillLight.position.set(-10, 8, -8);
      scene.add(fillLight);

      // ─── Architectural Materials ──────────────────────────────────────────
      const matBuilding = new THREE.MeshStandardMaterial({
        color: nightMode ? 0x2a2825 : (xrayMode ? 0x3d3a36 : (isDark ? 0x36332f : 0xdfd9ce)),
        roughness: 0.55,
        wireframe: xrayMode,
        transparent: xrayMode,
        opacity: xrayMode ? 0.35 : 1,
      });

      const matBalcony = new THREE.MeshStandardMaterial({
        color: nightMode ? 0x383530 : (isDark ? 0x48443e : 0xcfc8bc),
        roughness: 0.6,
      });

      const matWindow = new THREE.MeshBasicMaterial({
        color: nightMode ? 0xf5b041 : (isDark ? 0x5a7d9a : 0x7aaac8),
        transparent: true,
        opacity: nightMode ? 0.95 : 0.75,
      });

      const matGrass = new THREE.MeshStandardMaterial({
        color: nightMode ? 0x1f2e24 : (isDark ? 0x2d3e30 : 0x7c9878),
        roughness: 0.85,
      });

      const matPavement = new THREE.MeshStandardMaterial({
        color: nightMode ? 0x242321 : (isDark ? 0x2a2825 : 0xd2cbbf),
        roughness: 0.7,
      });

      const matRoad = new THREE.MeshStandardMaterial({
        color: nightMode ? 0x181716 : (isDark ? 0x1c1a19 : 0x9e988e),
        roughness: 0.8,
      });

      const matTreeFoliage = new THREE.MeshStandardMaterial({
        color: nightMode ? 0x182c1e : (isDark ? 0x253d2c : 0x5f805a),
        roughness: 0.75,
      });

      const matTreeTrunk = new THREE.MeshStandardMaterial({
        color: nightMode ? 0x2d211a : 0x6e5241,
        roughness: 0.9,
      });

      const matPipes = new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true });
      const matWires = new THREE.MeshBasicMaterial({ color: 0xf59e0b, wireframe: true });

      const root = new THREE.Group();

      // ─── 1. Surrounding Campus Ground (Grass, Driveway, Courtyard) ─────────
      // Main landscape base
      const groundGeo = new THREE.BoxGeometry(18, 0.4, 16);
      const groundMesh = new THREE.Mesh(groundGeo, matGrass);
      groundMesh.position.y = -0.2;
      groundMesh.receiveShadow = true;
      root.add(groundMesh);

      // Paved building plaza / courtyard
      const plazaGeo = new THREE.BoxGeometry(11, 0.05, 9);
      const plaza = new THREE.Mesh(plazaGeo, matPavement);
      plaza.position.set(-0.5, 0.03, 0);
      plaza.receiveShadow = true;
      root.add(plaza);

      // Society driveway road on the front right
      const roadGeo = new THREE.BoxGeometry(17.5, 0.04, 2.2);
      const road = new THREE.Mesh(roadGeo, matRoad);
      road.position.set(0, 0.02, 6.2);
      root.add(road);

      // Paved walking path connecting driveway to tower entrance
      const pathGeo = new THREE.BoxGeometry(1.8, 0.04, 3.5);
      const path = new THREE.Mesh(pathGeo, matPavement);
      path.position.set(0, 0.03, 3.5);
      root.add(path);

      // ─── 2. Community Park & Trees ─────────────────────────────────────────
      const treePositions = [
        [-6.5, -4.5], [-6.2, 2.5], [-5.5, 5.0],
        [6.2, -5.0], [6.5, -1.5], [6.0, 3.5],
        [-3.0, -6.0], [3.2, -5.8]
      ];

      treePositions.forEach(([tx, tz]) => {
        // Trunk
        const trunkGeo = new THREE.CylinderGeometry(0.12, 0.16, 0.9, 8);
        const trunk = new THREE.Mesh(trunkGeo, matTreeTrunk);
        trunk.position.set(tx, 0.45, tz);
        root.add(trunk);

        // Foliage (double tier for architectural low-poly look)
        const foliageGeo1 = new THREE.ConeGeometry(0.85, 1.4, 7);
        const foliage1 = new THREE.Mesh(foliageGeo1, matTreeFoliage);
        foliage1.position.set(tx, 1.3, tz);
        root.add(foliage1);

        const foliageGeo2 = new THREE.ConeGeometry(0.65, 1.1, 7);
        const foliage2 = new THREE.Mesh(foliageGeo2, matTreeFoliage);
        foliage2.position.set(tx, 2.0, tz);
        root.add(foliage2);
      });

      // Garden perimeter hedges
      const hedgeGeo = new THREE.BoxGeometry(4.5, 0.35, 0.4);
      const hedge1 = new THREE.Mesh(hedgeGeo, matTreeFoliage);
      hedge1.position.set(-4.0, 0.18, 4.8);
      root.add(hedge1);

      const hedge2 = new THREE.Mesh(hedgeGeo, matTreeFoliage);
      hedge2.position.set(4.0, 0.18, 4.8);
      root.add(hedge2);

      // Courtyard wooden benches
      const benchGeo = new THREE.BoxGeometry(1.0, 0.2, 0.35);
      const benchMat = new THREE.MeshStandardMaterial({ color: 0x8a6245 });
      const bench1 = new THREE.Mesh(benchGeo, benchMat);
      bench1.position.set(-3.5, 0.15, 2.0);
      root.add(bench1);

      const bench2 = new THREE.Mesh(benchGeo, benchMat);
      bench2.position.set(3.5, 0.15, 2.0);
      root.add(bench2);

      // ─── 3. Main Residential Tower (6 Floors + Balconies) ──────────────────
      const floorsCount = 6;
      const floorH = 0.72;
      const towerW = 4.2;
      const towerD = 3.4;

      for (let f = 0; f < floorsCount; f++) {
        const fy = f * (floorH + 0.08);

        // Floor Slab
        const slabGeo = new THREE.BoxGeometry(towerW, floorH, towerD);
        const slab = new THREE.Mesh(slabGeo, matBuilding);
        slab.position.set(0, fy + floorH / 2, 0);
        slab.castShadow = true;
        slab.receiveShadow = true;
        slab.userData = { floorNumber: f + 1 };
        root.add(slab);
        interactiveObjects.push(slab);

        // Balconies
        const balconyGeo = new THREE.BoxGeometry(1.6, 0.2, 0.6);
        const balcony = new THREE.Mesh(balconyGeo, matBalcony);
        balcony.position.set(0.8, fy + 0.12, towerD / 2 + 0.3);
        root.add(balcony);

        // Windows (Front & Back)
        for (let w = 0; w < 4; w++) {
          const wx = (w - 1.5) * 0.95;
          const winGeo = new THREE.BoxGeometry(0.48, 0.38, 0.04);
          const winFront = new THREE.Mesh(winGeo, matWindow);
          winFront.position.set(wx, fy + floorH / 2, towerD / 2 + 0.02);
          root.add(winFront);

          const winBack = new THREE.Mesh(winGeo, matWindow);
          winBack.position.set(wx, fy + floorH / 2, -towerDepth(towerD) - 0.02);
          root.add(winBack);
        }

        // X-Ray internal conduits
        if (xrayMode) {
          const pipeGeo = new THREE.CylinderGeometry(0.06, 0.06, floorH, 8);
          const pipe = new THREE.Mesh(pipeGeo, matPipes);
          pipe.position.set(-1.3, fy + floorH / 2, 0.7);
          root.add(pipe);

          const wireGeo = new THREE.BoxGeometry(towerW - 0.6, 0.03, 0.03);
          const wire = new THREE.Mesh(wireGeo, matWires);
          wire.position.set(0, fy + floorH - 0.1, 0);
          root.add(wire);
        }
      }

      function towerDepth(td) {
        return td / 2;
      }

      // ─── 4. Rooftop Overhead Water Tank ───────────────────────────────────
      const tankGeo = new THREE.CylinderGeometry(0.8, 0.8, 0.9, 16);
      const tankMat = new THREE.MeshStandardMaterial({
        color: nightMode ? 0x3d352e : (isDark ? 0x4a443c : 0xb5503a),
        roughness: 0.4,
      });
      const tank = new THREE.Mesh(tankGeo, tankMat);
      tank.position.set(-1.0, floorsCount * (floorH + 0.08) + 0.45, 0);
      root.add(tank);

      // Rooftop parapet border
      const parapetGeo = new THREE.BoxGeometry(towerW + 0.1, 0.25, towerD + 0.1);
      const parapet = new THREE.Mesh(parapetGeo, matBalcony);
      parapet.position.set(0, floorsCount * (floorH + 0.08) + 0.12, 0);
      root.add(parapet);

      // ─── 5. Pulsing Maintenance Alert Marker ──────────────────────────────
      const beaconGeo = new THREE.SphereGeometry(0.2, 16, 16);
      const beaconMat = new THREE.MeshBasicMaterial({ color: 0xd9654c });
      const beacon = new THREE.Mesh(beaconGeo, beaconMat);
      beacon.position.set(1.4, 3 * (floorH + 0.08) + 0.38, towerD / 2 + 0.35);
      root.add(beacon);

      // ─── 6. Ambient Light Particles ───────────────────────────────────────
      const particleCount = 50;
      const particleGeo = new THREE.BufferGeometry();
      const particlePositions = new Float32Array(particleCount * 3);

      for (let i = 0; i < particleCount * 3; i += 3) {
        particlePositions[i] = (Math.random() - 0.5) * 16;
        particlePositions[i + 1] = Math.random() * 7 + 0.5;
        particlePositions[i + 2] = (Math.random() - 0.5) * 16;
      }
      particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));

      const particleMat = new THREE.PointsMaterial({
        color: nightMode ? 0xffcc88 : 0x8c867e,
        size: 0.07,
        transparent: true,
        opacity: nightMode ? 0.7 : 0.45,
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
          targetCameraY = Math.max(2.5, Math.min(13, targetCameraY - dy * 0.02));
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
          rotY += 0.0018;
        }

        currentCameraY += (targetCameraY - currentCameraY) * 0.08;
        currentZoom += (targetZoom - currentZoom) * 0.08;

        root.rotation.y = rotY;
        camera.position.set(
          Math.sin(0.45) * currentZoom,
          currentCameraY,
          Math.cos(0.45) * currentZoom
        );
        camera.lookAt(0, 2.3, 0);

        const beaconScale = 1 + Math.sin(time * 3) * 0.22;
        beacon.scale.set(beaconScale, beaconScale, beaconScale);

        particles.rotation.y += 0.0004;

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
  }, [nightMode, xrayMode, isDark, complaints.length]);

  return (
    <div
      className="no-cursor-glow"
      style={{ position: 'relative', width: '100%', height: '100%', minHeight: '380px' }}
    >
      <div ref={mountRef} style={{ width: '100%', height: '100%', minHeight: '380px' }} />

      {/* Sandbox Controls (Clean, Professional Typography - No Emojis) */}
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
          title="Toggle Daylight / Twilight Night Illumination"
        >
          {nightMode ? 'Twilight Illumination' : 'Daylight Mode'}
        </button>

        <button
          className={`btn btn--sm ${xrayMode ? 'btn--primary' : 'btn--secondary'}`}
          onClick={() => {
            setXrayMode(!xrayMode);
            sounds.playClick();
          }}
          title="Toggle Infrastructure X-Ray Mode"
        >
          {xrayMode ? 'X-Ray Active' : 'Solid Facade'}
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
        <div className="label">Residential Tower</div>
        <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
          {focusedFloor ? `Inspecting Floor ${focusedFloor}` : 'Click any floor slab to focus · Drag to rotate'}
        </div>
      </div>
    </div>
  );
}
