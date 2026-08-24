import { useEffect, useRef } from 'react';

/**
 * BuildingScene — Architectural Three.js building visualization
 *
 * Renders a minimal residential building in warm charcoal geometry.
 * Used on: Login page (large), Resident dashboard (medium), Admin sidebar (micro).
 *
 * Props:
 *   highlightFloor {number} — Which floor to highlight in terracotta (0-indexed)
 *   floors         {number} — Total number of floors to render (default 8)
 *   compact        {boolean} — Smaller/simpler rendering for embedded contexts
 *   interactive    {boolean} — Allow drag-to-rotate (default true)
 */
export default function BuildingScene({
  highlightFloor = 3,
  floors = 8,
  compact = false,
  interactive = true,
}) {
  const mountRef = useRef(null);
  const sceneRef = useRef(null);

  useEffect(() => {
    let renderer, scene, camera, animId;
    let isDragging = false;
    let previousMouseX = 0;
    let rotationY = 0.3;

    // Lazy-load Three.js
    import('three').then((THREE) => {
      const mount = mountRef.current;
      if (!mount) return;

      const W = mount.clientWidth;
      const H = mount.clientHeight;

      // Renderer
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(W, H);
      renderer.setClearColor(0x000000, 0);
      mount.appendChild(renderer.domElement);

      // Scene
      scene = new THREE.Scene();
      sceneRef.current = scene;

      // Camera
      const aspect = W / H;
      camera = new THREE.PerspectiveCamera(compact ? 55 : 45, aspect, 0.1, 100);
      camera.position.set(compact ? 6 : 9, compact ? 5 : 7, compact ? 6 : 9);
      camera.lookAt(0, floors * 0.4, 0);

      // Lights — warm directional + ambient
      const ambient = new THREE.AmbientLight(0xf5f1eb, compact ? 1.0 : 0.75);
      scene.add(ambient);

      const dirLight = new THREE.DirectionalLight(0xfff8f0, compact ? 0.6 : 0.9);
      dirLight.position.set(8, 12, 6);
      scene.add(dirLight);

      const fillLight = new THREE.DirectionalLight(0xe8e0d5, 0.3);
      fillLight.position.set(-6, 4, -4);
      scene.add(fillLight);

      // Materials
      const buildingMat = new THREE.MeshLambertMaterial({ color: 0x2a2622 });
      const floorMat = new THREE.MeshLambertMaterial({ color: 0x3a3632 });
      const windowMat = new THREE.MeshLambertMaterial({ color: 0x4a453f });
      const highlightMat = new THREE.MeshLambertMaterial({ color: 0xb5503a });
      const highlightWindowMat = new THREE.MeshLambertMaterial({ color: 0xd47a60 });
      const groundMat = new THREE.MeshLambertMaterial({ color: 0x1a1814 });

      const floorHeight = compact ? 0.55 : 0.65;
      const floorGap = compact ? 0.08 : 0.1;
      const buildingW = compact ? 2.2 : 2.8;
      const buildingD = compact ? 1.4 : 1.8;

      // Building group
      const building = new THREE.Group();

      for (let i = 0; i < floors; i++) {
        const y = i * (floorHeight + floorGap);
        const isHighlight = i === highlightFloor;

        // Floor slab
        const slabGeo = new THREE.BoxGeometry(buildingW, floorHeight, buildingD);
        const slab = new THREE.Mesh(slabGeo, isHighlight ? highlightMat : buildingMat);
        slab.position.y = y;
        building.add(slab);

        // Floor separator
        const sepGeo = new THREE.BoxGeometry(buildingW + 0.08, 0.04, buildingD + 0.08);
        const sep = new THREE.Mesh(sepGeo, floorMat);
        sep.position.y = y + floorHeight / 2 + 0.02;
        building.add(sep);

        // Windows — front face
        const winCount = 3;
        for (let w = 0; w < winCount; w++) {
          const wx = (w - (winCount - 1) / 2) * (buildingW / winCount);
          const winGeo = new THREE.BoxGeometry(0.35, 0.3, 0.04);
          const win = new THREE.Mesh(winGeo, isHighlight ? highlightWindowMat : windowMat);
          win.position.set(wx, y + 0.05, buildingD / 2 + 0.02);
          building.add(win);
        }
      }

      // Roof parapet
      const parapetGeo = new THREE.BoxGeometry(buildingW + 0.12, 0.2, buildingD + 0.12);
      const parapet = new THREE.Mesh(parapetGeo, floorMat);
      parapet.position.y = floors * (floorHeight + floorGap) + 0.1;
      building.add(parapet);

      // Ground plane
      const groundGeo = new THREE.BoxGeometry(buildingW + 1.5, 0.06, buildingD + 1.5);
      const ground = new THREE.Mesh(groundGeo, groundMat);
      ground.position.y = -0.1;
      building.add(ground);

      // Wing building (secondary mass, smaller — adds architectural interest)
      if (!compact) {
        const wing = new THREE.Group();
        const wingFloors = Math.floor(floors * 0.6);
        const wingW = 1.4;
        const wingD = 1.2;

        for (let i = 0; i < wingFloors; i++) {
          const y = i * (floorHeight + floorGap);
          const wGeo = new THREE.BoxGeometry(wingW, floorHeight, wingD);
          const wSlab = new THREE.Mesh(wGeo, buildingMat);
          wSlab.position.y = y;
          wing.add(wSlab);

          const wSepGeo = new THREE.BoxGeometry(wingW + 0.06, 0.04, wingD + 0.06);
          const wSep = new THREE.Mesh(wSepGeo, floorMat);
          wSep.position.y = y + floorHeight / 2 + 0.02;
          wing.add(wSep);
        }

        wing.position.set(buildingW / 2 + wingW / 2 + 0.15, 0, 0.2);
        building.add(wing);
      }

      building.position.y = -(floors * (floorHeight + floorGap)) / 2;
      scene.add(building);

      // Interaction
      const onMouseDown = (e) => {
        if (!interactive) return;
        isDragging = true;
        previousMouseX = e.clientX || (e.touches && e.touches[0].clientX) || 0;
      };
      const onMouseMove = (e) => {
        if (!isDragging || !interactive) return;
        const x = e.clientX || (e.touches && e.touches[0].clientX) || 0;
        rotationY += (x - previousMouseX) * 0.008;
        previousMouseX = x;
      };
      const onMouseUp = () => { isDragging = false; };

      renderer.domElement.addEventListener('mousedown', onMouseDown);
      renderer.domElement.addEventListener('mousemove', onMouseMove);
      renderer.domElement.addEventListener('mouseup', onMouseUp);
      renderer.domElement.addEventListener('touchstart', onMouseDown, { passive: true });
      renderer.domElement.addEventListener('touchmove', onMouseMove, { passive: true });
      renderer.domElement.addEventListener('touchend', onMouseUp);

      // Resize
      const onResize = () => {
        if (!mount || !renderer) return;
        const w = mount.clientWidth;
        const h = mount.clientHeight;
        renderer.setSize(w, h);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      };
      window.addEventListener('resize', onResize);

      // Animation loop — very slow drift
      const animate = () => {
        animId = requestAnimationFrame(animate);
        if (!isDragging) {
          rotationY += 0.0015; // Barely perceptible ambient rotation
        }
        building.rotation.y = rotationY;
        renderer.render(scene, camera);
      };
      animate();

      // Cleanup
      return () => {
        cancelAnimationFrame(animId);
        window.removeEventListener('resize', onResize);
        if (mount && renderer.domElement.parentNode === mount) {
          mount.removeChild(renderer.domElement);
        }
        renderer.dispose();
      };
    }).catch(() => {
      // WebGL not available — render nothing, parent shows fallback
    });

    return () => {
      cancelAnimationFrame(sceneRef._animId);
    };
  }, [highlightFloor, floors, compact, interactive]);

  return <div ref={mountRef} className="threejs-canvas-wrapper" style={{ width: '100%', height: '100%' }} />;
}
