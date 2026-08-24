import { useEffect, useRef } from 'react';

/**
 * FloorPlanScene — Top-down 3D floor plan visualization
 * Used as a dynamic background element on dashboard pages.
 * Shows a simplified apartment floor grid with activity indicators.
 *
 * Props:
 *   complaints  {array}  — Active complaints to visualize as activity cells
 *   apartments  {array}  — List of apartment identifiers
 */
export default function FloorPlanScene({ complaints = [], style = {} }) {
  const mountRef = useRef(null);

  useEffect(() => {
    let renderer, scene, camera, animId;

    import('three').then((THREE) => {
      const mount = mountRef.current;
      if (!mount) return;

      const W = mount.clientWidth;
      const H = mount.clientHeight;
      if (W === 0 || H === 0) return;

      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(W, H);
      renderer.setClearColor(0x000000, 0);
      mount.appendChild(renderer.domElement);

      scene = new THREE.Scene();

      // Orthographic-style perspective from above and slightly angled
      camera = new THREE.PerspectiveCamera(50, W / H, 0.1, 100);
      camera.position.set(0, 14, 7);
      camera.lookAt(0, 0, 0);

      // Lighting
      const ambient = new THREE.AmbientLight(0xf5f1eb, 0.9);
      scene.add(ambient);
      const dir = new THREE.DirectionalLight(0xfff8f0, 0.6);
      dir.position.set(5, 10, 5);
      scene.add(dir);

      // Materials
      const wallMat = new THREE.MeshLambertMaterial({ color: 0x2a2622 });
      const floorMat = new THREE.MeshLambertMaterial({ color: 0x3a3632 });
      const roomMat = new THREE.MeshLambertMaterial({ color: 0x332e2a });
      const activeMat = new THREE.MeshLambertMaterial({ color: 0xb5503a }); // Terracotta for active
      const resolvedMat = new THREE.MeshLambertMaterial({ color: 0x4a7a55 }); // Muted green resolved

      const GRID_X = 5;
      const GRID_Z = 4;
      const ROOM_W = 1.6;
      const ROOM_D = 1.3;
      const WALL_T = 0.1;
      const ROOM_H = 0.18;

      const grid = new THREE.Group();

      // Active complaint categories for highlighting
      const activeCategories = new Set(complaints.filter(c => c.status !== 'RESOLVED').map((_, i) => i % (GRID_X * GRID_Z)));
      const resolvedIdx = new Set(complaints.filter(c => c.status === 'RESOLVED').map((_, i) => (i + 2) % (GRID_X * GRID_Z)));

      for (let x = 0; x < GRID_X; x++) {
        for (let z = 0; z < GRID_Z; z++) {
          const idx = x * GRID_Z + z;
          const px = (x - (GRID_X - 1) / 2) * (ROOM_W + WALL_T);
          const pz = (z - (GRID_Z - 1) / 2) * (ROOM_D + WALL_T);

          const isActive = activeCategories.has(idx);
          const isResolved = resolvedIdx.has(idx);
          const mat = isActive ? activeMat : isResolved ? resolvedMat : roomMat;

          // Room floor
          const roomGeo = new THREE.BoxGeometry(ROOM_W, ROOM_H, ROOM_D);
          const room = new THREE.Mesh(roomGeo, mat);
          room.position.set(px, 0, pz);
          grid.add(room);

          // Walls (thin lines)
          const wallH = 0.35;
          const walls = [
            { pos: [px + ROOM_W / 2 + WALL_T / 2, wallH / 2, pz], size: [WALL_T, wallH, ROOM_D] },
            { pos: [px, wallH / 2, pz + ROOM_D / 2 + WALL_T / 2], size: [ROOM_W, wallH, WALL_T] },
          ];
          walls.forEach(({ pos, size }) => {
            const wGeo = new THREE.BoxGeometry(...size);
            const wall = new THREE.Mesh(wGeo, wallMat);
            wall.position.set(...pos);
            grid.add(wall);
          });
        }
      }

      // Outer boundary
      const boundW = GRID_X * (ROOM_W + WALL_T) + WALL_T;
      const boundD = GRID_Z * (ROOM_D + WALL_T) + WALL_T;

      // Base plate
      const baseGeo = new THREE.BoxGeometry(boundW + 0.3, 0.06, boundD + 0.3);
      const base = new THREE.Mesh(baseGeo, floorMat);
      base.position.y = -0.1;
      grid.add(base);

      scene.add(grid);

      // Gentle rotation animation
      let time = 0;
      const animate = () => {
        animId = requestAnimationFrame(animate);
        time += 0.003;
        grid.rotation.y = Math.sin(time * 0.4) * 0.15; // Gentle sway, not full rotation
        renderer.render(scene, camera);
      };
      animate();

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

      return () => {
        cancelAnimationFrame(animId);
        window.removeEventListener('resize', onResize);
        if (mount && renderer.domElement.parentNode === mount) {
          mount.removeChild(renderer.domElement);
        }
        renderer.dispose();
      };
    }).catch(() => {});
  }, [complaints.length]);

  return (
    <div
      ref={mountRef}
      className="threejs-canvas-wrapper"
      style={{ width: '100%', height: '100%', ...style }}
    />
  );
}
