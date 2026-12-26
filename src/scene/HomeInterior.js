import * as THREE from 'three';
import {
  FLOOR_STYLES,
  WINDOW_STYLES,
  FURNITURE_MAP,
  createFurnitureMesh
} from './BuildingModels.js';

// Sistem Interior 3D 5 Ruangan — Lestari Ternak 3D (Fase 7)
// Floorplan 14m × 11m (x: -7..7, z: -5.5..5.5), terbuka halus hanya saat pemain masuk ke Rumah Utama.

export const HOME_BOUNDS = { minX: -6.45, maxX: 6.45, minZ: -4.95, maxZ: 4.95 };
export const HOME_DOOR_POS = { x: 0, z: 5.15 };

export const DEFAULT_HOME_FURNITURE = [
  // Ruang Tamu (tengah-selatan)
  { uid: 'furn_rug_1', typeId: 'karpet_tenun', x: 0.0, z: 2.0, rot: 0 },
  { uid: 'furn_sofa_1', typeId: 'sofa', x: 0.0, z: 0.9, rot: 0 },
  { uid: 'furn_table_1', typeId: 'meja_tamu', x: 0.0, z: 2.15, rot: 0 },
  { uid: 'furn_chair_1', typeId: 'kursi_kayu', x: -1.8, z: 2.15, rot: 1.57 },
  { uid: 'furn_plant_1', typeId: 'tanaman_hias', x: 2.1, z: 4.2, rot: 0 },
  { uid: 'furn_lamp_1', typeId: 'lampu_berdiri', x: -2.1, z: 0.9, rot: 0 },
  { uid: 'furn_art_1', typeId: 'lukisan_dinding', x: 0.0, z: -0.05, rot: 0 },
  // Kamar Tidur (barat-selatan)
  { uid: 'furn_bed_1', typeId: 'tempat_tidur', x: -5.2, z: 2.6, rot: 0 },
  { uid: 'furn_wardrobe_1', typeId: 'lemari_pakaian', x: -5.8, z: 0.45, rot: 1.57 },
  // Dapur (timur-selatan)
  { uid: 'furn_stove_1', typeId: 'kompor_dapur', x: 5.3, z: 1.8, rot: -1.57 },
  { uid: 'furn_plant_2', typeId: 'tanaman_hias', x: 5.7, z: 4.3, rot: 0 },
  // Kamar Mandi (barat-utara)
  { uid: 'furn_bath_1', typeId: 'bak_mandi', x: -4.9, z: -3.5, rot: 0 },
  // Ruang Penyimpanan (timur-utara)
  { uid: 'furn_shelf_1', typeId: 'rak_simpan', x: 4.9, z: -3.6, rot: 0 }
];

export const HOME_ROOMS = [
  { id: 'ruang_tamu', name: 'Ruang Tamu', icon: '🛋️', x1: -2.6, x2: 2.6, z1: -0.5, z2: 5.5 },
  { id: 'kamar_tidur', name: 'Kamar Tidur', icon: '🛏️', x1: -7.0, x2: -2.6, z1: -0.5, z2: 5.5 },
  { id: 'dapur', name: 'Dapur', icon: '🍳', x1: 2.6, x2: 7.0, z1: -0.5, z2: 5.5 },
  { id: 'kamar_mandi', name: 'Kamar Mandi', icon: '🛁', x1: -7.0, x2: 0.0, z1: -5.5, z2: -0.5 },
  { id: 'ruang_simpan', name: 'Ruang Penyimpanan', icon: '📦', x1: 0.0, x2: 7.0, z1: -5.5, z2: -0.5 }
];

export class HomeInteriorManager {
  constructor(parentScene) {
    this.group = new THREE.Group();
    this.group.visible = false;
    parentScene.add(this.group);

    this.floorMesh = null;
    this.wallMeshes = [];
    this.doorMesh = null;
    this.windowMeshes = [];
    this.interiorLights = [];
    this.furnitureMeshes = new Map();
    this.furnitureList = [];
    this.styleCfg = {};
    this.steamParticles = [];
    this.roomMarkers = [];

    this._buildShell();
  }

  _buildShell() {
    // Lantai utama interior (14m x 11m)
    const floorMat = new THREE.MeshStandardMaterial({ color: 0xa8764c, roughness: 0.82 });
    const floor = new THREE.Mesh(new THREE.BoxGeometry(14.2, 0.2, 11.2), floorMat);
    floor.position.set(0, -0.1, 0);
    floor.receiveShadow = true;
    this.floorMesh = floor;
    this.group.add(floor);

    // Alas keramik kamar mandi agar beda suasana
    const bathTile = new THREE.Mesh(
      new THREE.BoxGeometry(6.9, 0.03, 4.9),
      new THREE.MeshStandardMaterial({ color: 0xdbe9ee, roughness: 0.45, metalness: 0.08 })
    );
    bathTile.position.set(-3.45, 0.015, -3.0);
    bathTile.receiveShadow = true;
    this.group.add(bathTile);

    // Alas dapur
    const kitchenTile = new THREE.Mesh(
      new THREE.BoxGeometry(4.3, 0.03, 5.8),
      new THREE.MeshStandardMaterial({ color: 0xe6dcc8, roughness: 0.58 })
    );
    kitchenTile.position.set(4.8, 0.015, 2.55);
    kitchenTile.receiveShadow = true;
    this.group.add(kitchenTile);

    // Dinding luar (belakang & samping tinggi; dinding depan rendah agar kamera bebas)
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xf3ead8, roughness: 0.9 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x6a4526, roughness: 0.88 });
    const makeWall = (w, h, d, x, y, z) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
      m.position.set(x, y, z);
      m.castShadow = true;
      m.receiveShadow = true;
      this.group.add(m);
      this.wallMeshes.push(m);
      return m;
    };

    // Dinding luar
    makeWall(14.4, 3.0, 0.28, 0, 1.5, -5.5);     // Utara (belakang)
    makeWall(0.28, 3.0, 11.2, -7.0, 1.5, 0);     // Barat
    makeWall(0.28, 3.0, 11.2, 7.0, 1.5, 0);      // Timur
    // Dinding selatan pendek (dipotong pintu depan)
    makeWall(5.8, 0.85, 0.24, -4.1, 0.425, 5.5);
    makeWall(5.8, 0.85, 0.24, 4.1, 0.425, 5.5);

    // Sekat antar ruangan (rendah/terbuka rapi dengan gap pintu)
    makeWall(2.6, 1.85, 0.18, -5.6, 0.925, -0.5); // Kamar mandi - Kamar tidur (pintu di x=-3.6)
    makeWall(2.6, 1.85, 0.18, -1.2, 0.925, -0.5); // Tengah utara
    makeWall(2.6, 1.85, 0.18, 5.6, 0.925, -0.5);  // Penyimpanan - Dapur (pintu di x=3.6)
    makeWall(0.18, 1.85, 3.4, 0.0, 0.925, -3.7);  // Kamar mandi - Penyimpanan (pintu di z=-1.3)
    makeWall(0.18, 1.55, 2.2, -2.6, 0.775, 4.2);  // Sekat Kamar Tidur - Ruang Tamu (terbuka di z=0..3)
    makeWall(0.18, 1.55, 2.2, 2.6, 0.775, 4.2);   // Sekat Dapur - Ruang Tamu

    // Lis kayu bawah dinding utara
    const baseboard = new THREE.Mesh(new THREE.BoxGeometry(14.1, 0.18, 0.34), trimMat);
    baseboard.position.set(0, 0.09, -5.45);
    this.group.add(baseboard);

    // Pintu depan (keluar)
    const doorMat = new THREE.MeshStandardMaterial({ color: 0x6f451f, roughness: 0.82 });
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.75, 0.16), doorMat);
    door.position.set(0, 0.88, 5.42);
    door.userData.isExitDoor = true;
    this.doorMesh = door;
    this.group.add(door);

    const matWelcome = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 0.03, 0.8),
      new THREE.MeshStandardMaterial({ color: 0xc97a16, roughness: 0.96 })
    );
    matWelcome.position.set(0, 0.02, 4.82);
    this.group.add(matWelcome);

    // Jendela bercahaya di dinding utara
    const winMat = new THREE.MeshStandardMaterial({
      color: 0xffe599,
      emissive: 0xffbe4f,
      emissiveIntensity: 0.55,
      roughness: 0.25
    });
    [-4.2, -1.2, 2.2, 5.0].forEach((wx) => {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.05, 0.16), trimMat);
      frame.position.set(wx, 1.9, -5.36);
      this.group.add(frame);
      const pane = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.84, 0.18), winMat);
      pane.position.set(wx, 1.9, -5.34);
      this.group.add(pane);
      this.windowMeshes.push(pane);
    });

    // Pencahayaan hangat interior
    const amb = new THREE.PointLight(0xffe6b8, 1.4, 18, 1.2);
    amb.position.set(0, 4.2, 1.5);
    this.group.add(amb);
    const l2 = new THREE.PointLight(0xffdca2, 0.9, 14, 1.2);
    l2.position.set(-4.5, 3.6, -2.5);
    this.group.add(l2);
    const l3 = new THREE.PointLight(0xffdca2, 0.9, 14, 1.2);
    l3.position.set(4.5, 3.6, -2.5);
    this.group.add(l3);
    this.interiorLights.push(amb, l2, l3);

    // Partikel uap masakan dapur
    const steamMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.48 });
    const steamGeo = new THREE.SphereGeometry(0.11, 6, 6);
    for (let i = 0; i < 6; i++) {
      const s = new THREE.Mesh(steamGeo, steamMat.clone());
      s.visible = false;
      s.userData = { phase: i * 0.65, baseY: 1.25 };
      this.group.add(s);
      this.steamParticles.push(s);
    }
  }

  applyStyle(styleCfg = {}) {
    this.styleCfg = { ...styleCfg };
    const wallColor = styleCfg.wallColor || '#f3ead8';
    const floorDef = FLOOR_STYLES.find((f) => f.id === styleCfg.floorStyle) || FLOOR_STYLES[0];
    const winDef = WINDOW_STYLES.find((w) => w.id === styleCfg.windowStyle) || WINDOW_STYLES[0];
    const doorColor = styleCfg.doorColor || '#6f451f';

    this.wallMeshes.forEach((m) => m.material.color.set(wallColor));
    if (this.floorMesh) this.floorMesh.material.color.set(floorDef.color);
    if (this.doorMesh) this.doorMesh.material.color.set(doorColor);
    this.windowMeshes.forEach((w) => {
      w.material.color.set(winDef.color);
      w.material.emissive.set(winDef.emissive);
    });
    const lightCol = styleCfg.lampWarmth === 'neutral' ? 0xf5f8ff : 0xffe6b8;
    this.interiorLights.forEach((l) => l.color.setHex(lightCol));
  }

  syncFurniture(furnitureList = [], styleCfg = this.styleCfg) {
    this.furnitureList = furnitureList;
    this.applyStyle(styleCfg);
    const keep = new Set();

    furnitureList.forEach((item) => {
      keep.add(item.uid);
      let mesh = this.furnitureMeshes.get(item.uid);
      const styleKey = `${item.typeId}|${styleCfg.doorColor}|${styleCfg.rugColor}`;
      if (!mesh || mesh.userData.styleKey !== styleKey) {
        if (mesh) this.group.remove(mesh);
        mesh = createFurnitureMesh(item.typeId, styleCfg, false);
        mesh.userData.furnitureUid = item.uid;
        mesh.userData.furnitureType = item.typeId;
        mesh.userData.styleKey = styleKey;
        mesh.traverse((ch) => {
          ch.userData.furnitureUid = item.uid;
          ch.userData.furnitureType = item.typeId;
        });
        this.group.add(mesh);
        this.furnitureMeshes.set(item.uid, mesh);
      }
      mesh.position.set(item.x, 0, item.z);
      mesh.rotation.y = item.rot || 0;
    });

    for (const [uid, mesh] of this.furnitureMeshes.entries()) {
      if (!keep.has(uid)) {
        this.group.remove(mesh);
        this.furnitureMeshes.delete(uid);
      }
    }
  }

  getFurnitureMeshes() {
    return Array.from(this.furnitureMeshes.values());
  }

  getRoomAt(x, z) {
    for (const r of HOME_ROOMS) {
      if (x >= r.x1 && x <= r.x2 && z >= r.z1 && z <= r.z2) {
        return { id: r.id, name: r.name, icon: r.icon };
      }
    }
    return { id: 'ruang_tamu', name: 'Ruang Tamu', icon: '🛋️' };
  }

  resolveBounds(pos) {
    pos.x = THREE.MathUtils.clamp(pos.x, HOME_BOUNDS.minX, HOME_BOUNDS.maxX);
    pos.z = THREE.MathUtils.clamp(pos.z, HOME_BOUNDS.minZ, HOME_BOUNDS.maxZ);
    // Light collision around solid divider wall segments while keeping open doorways wide
    const segments = [
      { x1: -6.9, x2: -4.3, z: -0.5 },
      { x1: -2.5, x2: 0.1, z: -0.5 },
      { x1: 4.3, x2: 6.9, z: -0.5 }
    ];
    for (const s of segments) {
      if (pos.x > s.x1 - 0.25 && pos.x < s.x2 + 0.25 && Math.abs(pos.z - s.z) < 0.42) {
        pos.z = pos.z >= s.z ? s.z + 0.42 : s.z - 0.42;
      }
    }
  }

  getNearbyInteractable(px, pz) {
    const dDoor = Math.hypot(px - HOME_DOOR_POS.x, pz - HOME_DOOR_POS.z);
    let best = null;
    let bestD = Infinity;
    if (dDoor < 1.85) {
      best = { type: 'exit_door', id: 'front_door', distance: dDoor };
      bestD = dDoor;
    }

    for (const f of this.furnitureList) {
      const def = FURNITURE_MAP[f.typeId];
      if (!def || def.interact === 'decor') continue;
      const d = Math.hypot(px - f.x, pz - f.z);
      const reach = Math.max(def.w, def.d) * 0.55 + 1.25;
      if (d < reach && d < bestD) {
        bestD = d;
        best = {
          type: 'furniture',
          id: f.uid,
          data: { ...f, def },
          distance: d
        };
      }
    }
    return best;
  }

  update(dt, elapsed, isCooking = false) {
    if (!this.group.visible) return;
    const stove = this.furnitureList.find((f) => f.typeId === 'kompor_dapur');
    this.steamParticles.forEach((p, idx) => {
      if (!stove || !isCooking) {
        p.visible = false;
        return;
      }
      p.visible = true;
      const t = ((elapsed * 0.9 + p.userData.phase) % 1);
      p.position.set(
        stove.x + Math.sin(elapsed * 2.5 + idx) * 0.14,
        p.userData.baseY + t * 1.15,
        stove.z + Math.cos(elapsed * 2.1 + idx) * 0.14
      );
      p.scale.setScalar(0.6 + t * 1.2);
      p.material.opacity = (1 - t) * 0.45;
    });
    this.furnitureMeshes.forEach((mesh) => {
      if (mesh.userData.furnitureType === 'kompor_dapur') {
        const glow = mesh.getObjectByName('burnerGlow');
        if (glow && glow.material) {
          glow.material.emissiveIntensity = isCooking ? 1.1 + Math.sin(elapsed * 12) * 0.4 : 0.15;
        }
      }
    });
  }
}
