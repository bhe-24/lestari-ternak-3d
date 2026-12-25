import * as THREE from 'three';
import { createAnimalModel, createPeternakModel, updateAnimalAnimation } from './AnimalModels.js';

export const ZONES = {
  ayam: { center: new THREE.Vector3(-6.2, 0, 2.2), rx: 3.1, rz: 2.8 },
  sapi: { center: new THREE.Vector3(1.5, 0, 3.0), rx: 3.6, rz: 2.6 },
  kerbau: { center: new THREE.Vector3(8.0, 0, -2.0), rx: 3.2, rz: 2.8 }
};

export class FarmScene {
  constructor(canvas, badgeLayer, callbacks = {}) {
    this.canvas = canvas;
    this.badgeLayer = badgeLayer;
    this.callbacks = callbacks;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x9bd7f2);
    this.scene.fog = new THREE.FogExp2(0xc9e8f5, 0.0115);

    this.camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.1, 160);
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    // Orbit camera state
    this.orbit = {
      theta: 0.48,
      phi: 0.92,
      radius: 21.5,
      target: new THREE.Vector3(1.0, 0.8, 0.8),
      goalTarget: new THREE.Vector3(1.0, 0.8, 0.8),
      goalRadius: 21.5,
      goalPhi: 0.92,
      goalTheta: 0.48,
      isDragging: false,
      moved: false,
      lastX: 0,
      lastY: 0,
      pinchDist: 0
    };

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.animalMeshes = new Map();
    this.animalBadges = new Map();
    this.particles = [];
    this.clouds = [];
    this.waterMesh = null;
    this.selectionRing = null;
    this.selectedId = null;
    this.peternakTarget = new THREE.Vector3(-0.8, 0, -1.5);
    this.peternakActionTimer = 0;

    this.clock = new THREE.Clock();
    this.elapsed = 0;
    this.animalsStateRef = [];

    this._buildLighting();
    this._buildEnvironment();
    this._buildSelectionRing();
    this._buildPeternak();
    this._bindEvents();
    this._updateCameraImmediate();

    this._raf = null;
    this._running = false;
  }

  _buildLighting() {
    const hemi = new THREE.HemisphereLight(0xdff4ff, 0x6c8f47, 0.95);
    hemi.position.set(0, 30, 0);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff4d6, 1.85);
    sun.position.set(16, 26, 14);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 70;
    const d = 22;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0005;
    this.scene.add(sun);

    // Subtle warm bounce light from opposite angle
    const fill = new THREE.DirectionalLight(0xffdfb0, 0.35);
    fill.position.set(-14, 10, -12);
    this.scene.add(fill);
  }

  _buildEnvironment() {
    // Ground meadow
    const groundGeo = new THREE.CircleGeometry(55, 48);
    const groundMat = new THREE.MeshStandardMaterial({ color: 0x6ea84b, roughness: 0.95, metalness: 0.0 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);

    // Gentle distant rolling hills
    const hillMat = new THREE.MeshStandardMaterial({ color: 0x578e40, roughness: 0.98 });
    const hillPositions = [
      [-24, -22, 14, 4.8], [0, -28, 18, 6.2], [24, -24, 15, 5.2],
      [-32, 4, 12, 4.0], [32, 6, 14, 4.5]
    ];
    hillPositions.forEach(([x, z, r, h]) => {
      const hill = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), hillMat);
      hill.position.set(x, -0.4, z);
      hill.scale.set(1.25, h / r, 0.9);
      hill.receiveShadow = true;
      this.scene.add(hill);
    });

    // Dirt pathways connecting barn & enclosures
    const pathMat = new THREE.MeshStandardMaterial({ color: 0xc29c6d, roughness: 0.96 });
    const mainPath = new THREE.Mesh(new THREE.BoxGeometry(20, 0.05, 2.2), pathMat);
    mainPath.position.set(1.2, 0.02, -0.8);
    mainPath.receiveShadow = true;
    this.scene.add(mainPath);

    const barnPath = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.05, 7.5), pathMat);
    barnPath.position.set(-0.6, 0.025, -4.4);
    barnPath.receiveShadow = true;
    this.scene.add(barnPath);

    // Chicken coop ground patch (warm sandy straw)
    const coopPatch = new THREE.Mesh(
      new THREE.BoxGeometry(7.2, 0.04, 6.6),
      new THREE.MeshStandardMaterial({ color: 0xd9be8a, roughness: 0.95 })
    );
    coopPatch.position.set(-6.2, 0.02, 2.2);
    coopPatch.receiveShadow = true;
    this.scene.add(coopPatch);

    // Cow meadow patch (fresh lush green)
    const cowPatch = new THREE.Mesh(
      new THREE.BoxGeometry(8.4, 0.04, 6.2),
      new THREE.MeshStandardMaterial({ color: 0x5f9d3f, roughness: 0.95 })
    );
    cowPatch.position.set(1.5, 0.02, 3.0);
    cowPatch.receiveShadow = true;
    this.scene.add(cowPatch);

    // Kerbau mud wallow / water pond (kubangan lumpur & air)
    const pondRim = new THREE.Mesh(
      new THREE.CylinderGeometry(3.15, 3.4, 0.16, 20),
      new THREE.MeshStandardMaterial({ color: 0x856648, roughness: 0.95 })
    );
    pondRim.position.set(8.8, 0.05, -2.5);
    pondRim.receiveShadow = true;
    this.scene.add(pondRim);

    const pondWater = new THREE.Mesh(
      new THREE.CylinderGeometry(2.7, 2.7, 0.12, 20),
      new THREE.MeshStandardMaterial({
        color: 0x3f8ca8,
        roughness: 0.18,
        metalness: 0.15,
        transparent: true,
        opacity: 0.88
      })
    );
    pondWater.position.set(8.8, 0.1, -2.5);
    pondWater.receiveShadow = true;
    this.waterMesh = pondWater;
    this.scene.add(pondWater);

    // Traditional wooden barn (Kandang Utama Nusantara)
    this._buildBarn(new THREE.Vector3(-0.6, 0, -7.8));

    // Small chicken shelter (Kandang Ayam)
    this._buildChickenCoop(new THREE.Vector3(-8.4, 0, -0.3));

    // Wooden fences around zones
    this._buildFenceBox(-6.2, 2.2, 7.6, 7.0, 2.0); // Ayam zone (gate facing path)
    this._buildFenceBox(1.5, 3.0, 8.8, 6.6, 2.2);  // Sapi zone
    this._buildFenceBox(8.0, -2.0, 7.8, 7.0, 2.2, 'left'); // Kerbau zone

    // Feeding troughs & water troughs
    this._buildTrough(-4.4, 0.3, 1.3, false); // Ayam feed
    this._buildTrough(0.6, 0.8, 1.8, false);  // Sapi feed
    this._buildTrough(3.5, 1.2, 1.6, true);   // Sapi water
    this._buildTrough(6.2, 0.1, 1.6, false);  // Kerbau feed

    // Hay bales
    this._buildHayBale(-4.6, -5.8, 0.25);
    this._buildHayBale(-4.2, -6.9, -0.4);
    this._buildHayBale(4.0, -6.3, 0.5);

    // Shade trees & coconut palms (pohon rindang & kelapa Nusantara)
    this._buildTree(-12.5, -5.2, 1.25);
    this._buildTree(-11.8, 6.8, 1.0);
    this._buildTree(13.2, 4.5, 1.15);
    this._buildTree(13.8, -7.2, 1.35);
    this._buildTree(4.5, -10.8, 1.2);
    this._buildCoconutPalm(-9.5, -9.8, 1.1);
    this._buildCoconutPalm(12.2, -4.6, 1.0);

    // Colorful meadow flowers
    const flowerColors = [0xffd166, 0xef476f, 0xffffff, 0xff9f1c];
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2 + (i % 3) * 0.2;
      const r = 11.2 + (i % 4) * 1.4;
      const fx = Math.cos(a) * r;
      const fz = Math.sin(a) * r * 0.8;
      if (Math.abs(fz + 7.8) < 4 && Math.abs(fx) < 5) continue;
      const f = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.16, 0),
        new THREE.MeshStandardMaterial({ color: flowerColors[i % flowerColors.length], roughness: 0.7 })
      );
      f.position.set(fx, 0.16, fz);
      this.scene.add(f);
    }

    // Soft drifting clouds
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });
    for (let i = 0; i < 7; i++) {
      const cloud = new THREE.Group();
      const puffs = 3 + (i % 2);
      for (let p = 0; p < puffs; p++) {
        const s = 1.4 + (p === 1 ? 0.6 : 0);
        const puff = new THREE.Mesh(new THREE.SphereGeometry(s, 10, 8), cloudMat);
        puff.position.set((p - 1) * 1.6, (p === 1 ? 0.45 : 0), (p % 2) * 0.4);
        puff.scale.set(1.2, 0.62, 0.9);
        cloud.add(puff);
      }
      cloud.position.set(-22 + i * 8, 13.5 + (i % 3) * 1.8, -14 - (i % 2) * 8);
      cloud.userData = { speed: 0.4 + (i % 3) * 0.18 };
      this.clouds.push(cloud);
      this.scene.add(cloud);
    }
  }

  _buildBarn(pos) {
    const g = new THREE.Group();
    g.position.copy(pos);

    const woodMat = new THREE.MeshStandardMaterial({ color: 0x8d5524, roughness: 0.88 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xf4ecd8, roughness: 0.82 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xb5442b, roughness: 0.72 });
    const doorMat = new THREE.MeshStandardMaterial({ color: 0x5c3415, roughness: 0.9 });

    const walls = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.8, 4.8), woodMat);
    walls.position.y = 1.9;
    walls.castShadow = true;
    walls.receiveShadow = true;
    g.add(walls);

    // Corner white trims
    [-3.6, 3.6].forEach((x) => {
      [-2.4, 2.4].forEach((z) => {
        const trim = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.9, 0.24), trimMat);
        trim.position.set(x, 1.95, z);
        trim.castShadow = true;
        g.add(trim);
      });
    });

    // Pitched terracotta tile roof (atap genteng)
    const roofGeo = new THREE.ConeGeometry(5.6, 2.6, 4);
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.16, 1.0, 0.82);
    roof.position.y = 4.95;
    roof.castShadow = true;
    roof.receiveShadow = true;
    g.add(roof);

    // Main double doors
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.55, 0.2), trimMat);
    doorFrame.position.set(0, 1.28, 2.42);
    const door = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.35, 0.22), doorMat);
    door.position.set(0, 1.18, 2.46);
    const xBar1 = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 0.26), trimMat);
    xBar1.position.set(0, 1.18, 2.48);
    xBar1.rotation.z = 0.65;
    const xBar2 = xBar1.clone();
    xBar2.rotation.z = -0.65;
    g.add(doorFrame, door, xBar1, xBar2);

    // Side windows
    [-2.35, 2.35].forEach((x) => {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.9, 0.18), trimMat);
      win.position.set(x, 2.35, 2.42);
      const glass = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.7, 0.2), new THREE.MeshStandardMaterial({ color: 0x364f6b, roughness: 0.3 }));
      glass.position.set(x, 2.35, 2.44);
      g.add(win, glass);
    });

    // Hanging wooden sign plank above door
    const sign = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.52, 0.12), trimMat);
    sign.position.set(0, 3.05, 2.54);
    g.add(sign);

    this.scene.add(g);
  }

  _buildChickenCoop(pos) {
    const g = new THREE.Group();
    g.position.copy(pos);
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xc2935e, roughness: 0.85 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xa44a2a, roughness: 0.75 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.5, 2.0), wallMat);
    base.position.y = 0.75;
    base.castShadow = true;
    base.receiveShadow = true;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.26, 2.4), roofMat);
    roof.position.y = 1.68;
    roof.rotation.x = 0.22;
    roof.castShadow = true;
    const hole = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.75, 0.15), new THREE.MeshStandardMaterial({ color: 0x3e2716 }));
    hole.position.set(0.3, 0.38, 1.0);
    g.add(base, roof, hole);
    this.scene.add(g);
  }

  _buildFenceBox(cx, cz, w, d, gateWidth = 2.0, gateSide = 'back') {
    const postMat = new THREE.MeshStandardMaterial({ color: 0x7c532f, roughness: 0.9 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0x9b6b43, roughness: 0.88 });
    const addSegment = (x1, z1, x2, z2) => {
      const dist = Math.hypot(x2 - x1, z2 - z1);
      const steps = Math.max(1, Math.round(dist / 2.2));
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const px = x1 + (x2 - x1) * t;
        const pz = z1 + (z2 - z1) * t;
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.05, 0.18), postMat);
        post.position.set(px, 0.52, pz);
        post.castShadow = true;
        this.scene.add(post);
      }
      const midX = (x1 + x2) / 2;
      const midZ = (z1 + z2) / 2;
      const ang = Math.atan2(x2 - x1, z2 - z1);
      [0.36, 0.78].forEach((h) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.11, dist), railMat);
        rail.position.set(midX, h, midZ);
        rail.rotation.y = ang;
        rail.castShadow = true;
        this.scene.add(rail);
      });
    };

    const hw = w / 2, hd = d / 2;
    const xL = cx - hw, xR = cx + hw, zB = cz - hd, zF = cz + hd;
    // Front
    addSegment(xL, zF, xR, zF);
    // Back
    if (gateSide === 'back') {
      addSegment(xL, zB, cx - gateWidth / 2, zB);
      addSegment(cx + gateWidth / 2, zB, xR, zB);
    } else {
      addSegment(xL, zB, xR, zB);
    }
    // Left
    if (gateSide === 'left') {
      addSegment(xL, zB, xL, cz - gateWidth / 2);
      addSegment(xL, cz + gateWidth / 2, xL, zF);
    } else {
      addSegment(xL, zB, xL, zF);
    }
    // Right
    addSegment(xR, zB, xR, zF);
  }

  _buildTrough(x, z, length = 1.6, isWater = false) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x6f4e37, roughness: 0.9 });
    const box = new THREE.Mesh(new THREE.BoxGeometry(length, 0.42, 0.65), frameMat);
    box.position.y = 0.21;
    box.castShadow = true;
    box.receiveShadow = true;
    const fillColor = isWater ? 0x48a9c5 : 0xdcb454;
    const fill = new THREE.Mesh(
      new THREE.BoxGeometry(length - 0.16, 0.14, 0.48),
      new THREE.MeshStandardMaterial({ color: fillColor, roughness: isWater ? 0.18 : 0.9 })
    );
    fill.position.y = 0.38;
    g.add(box, fill);
    this.scene.add(g);
  }

  _buildHayBale(x, z, rotY = 0) {
    const bale = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.55, 0.9, 14),
      new THREE.MeshStandardMaterial({ color: 0xe0b94b, roughness: 0.95 })
    );
    bale.rotation.z = Math.PI / 2;
    bale.rotation.y = rotY;
    bale.position.set(x, 0.55, z);
    bale.castShadow = true;
    bale.receiveShadow = true;
    this.scene.add(bale);
  }

  _buildTree(x, z, scale = 1) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24 * scale, 0.36 * scale, 2.4 * scale, 8),
      new THREE.MeshStandardMaterial({ color: 0x6f482b, roughness: 0.92 })
    );
    trunk.position.y = 1.2 * scale;
    trunk.castShadow = true;
    g.add(trunk);

    const leafColors = [0x2d6a4f, 0x40916c, 0x52b788];
    const offsets = [
      [0, 3.0, 0, 1.55], [-0.75, 2.6, 0.45, 1.05], [0.8, 2.55, -0.35, 1.1], [0.1, 3.85, 0.25, 1.05]
    ];
    offsets.forEach(([ox, oy, oz, r], i) => {
      const f = new THREE.Mesh(
        new THREE.DodecahedronGeometry(r * scale, 1),
        new THREE.MeshStandardMaterial({ color: leafColors[i % leafColors.length], roughness: 0.85 })
      );
      f.position.set(ox * scale, oy * scale, oz * scale);
      f.castShadow = true;
      f.receiveShadow = true;
      g.add(f);
    });
    this.scene.add(g);
  }

  _buildCoconutPalm(x, z, scale = 1) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x8b6745, roughness: 0.9 });
    for (let i = 0; i < 6; i++) {
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * scale, 0.24 * scale, 0.9 * scale, 8), trunkMat);
      seg.position.set(Math.sin(i * 0.22) * 0.35, i * 0.8 * scale + 0.45 * scale, 0);
      seg.rotation.z = -0.06;
      seg.castShadow = true;
      g.add(seg);
    }
    const top = new THREE.Group();
    top.position.set(Math.sin(5 * 0.22) * 0.35 + 0.08, 4.9 * scale, 0);
    const frondMat = new THREE.MeshStandardMaterial({ color: 0x3b8c52, roughness: 0.78 });
    for (let i = 0; i < 6; i++) {
      const frond = new THREE.Mesh(new THREE.BoxGeometry(0.42 * scale, 0.12 * scale, 2.5 * scale), frondMat);
      const a = (i / 6) * Math.PI * 2;
      frond.position.set(Math.sin(a) * 1.1 * scale, -0.15, Math.cos(a) * 1.1 * scale);
      frond.rotation.y = a;
      frond.rotation.x = 0.28;
      frond.castShadow = true;
      top.add(frond);
    }
    g.add(top);
    this.scene.add(g);
  }

  _buildSelectionRing() {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.18, 28),
      new THREE.MeshBasicMaterial({ color: 0xffd166, side: THREE.DoubleSide, transparent: true, opacity: 0.92 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.06;
    ring.visible = false;
    this.selectionRing = ring;
    this.scene.add(ring);
  }

  _buildPeternak() {
    this.peternak = createPeternakModel();
    this.peternak.position.set(-0.8, 0, -1.5);
    this.scene.add(this.peternak);
  }

  syncAnimals(animals) {
    this.animalsStateRef = animals;
    const aliveIds = new Set(animals.map((a) => a.id));

    // Remove stale meshes
    for (const [id, mesh] of this.animalMeshes.entries()) {
      if (!aliveIds.has(id)) {
        this.scene.remove(mesh);
        this.animalMeshes.delete(id);
        const badge = this.animalBadges.get(id);
        if (badge) badge.remove();
        this.animalBadges.delete(id);
      }
    }

    // Add missing meshes
    animals.forEach((a, idx) => {
      if (!this.animalMeshes.has(a.id)) {
        const mesh = createAnimalModel(a.species, a.variant);
        const zone = ZONES[a.species] || ZONES.sapi;
        const spreadX = (a.homeOffset?.x ?? ((idx % 3) - 1) * 1.6);
        const spreadZ = (a.homeOffset?.z ?? (Math.floor(idx / 3) - 0.5) * 1.6);
        mesh.position.set(zone.center.x + spreadX, 0, zone.center.z + spreadZ);
        mesh.rotation.y = Math.random() * Math.PI * 2;
        mesh.userData.animalId = a.id;
        mesh.userData.animSeed = idx * 1.7;
        if (a.species === 'ayam') {
          mesh.userData.badgeHeight += (idx % 2) * 0.42;
        }
        mesh.userData.wanderTarget = mesh.position.clone();
        mesh.userData.waitTimer = 1 + Math.random() * 2;
        mesh.traverse((child) => { child.userData.animalId = a.id; });
        this.scene.add(mesh);
        this.animalMeshes.set(a.id, mesh);

        // Floating status badge
        const badge = document.createElement('button');
        badge.type = 'button';
        badge.className = 'animal-badge';
        badge.setAttribute('data-animal-id', a.id);
        badge.addEventListener('click', (e) => {
          e.stopPropagation();
          if (this.callbacks.onSelectAnimal) this.callbacks.onSelectAnimal(a.id);
        });
        this.badgeLayer.appendChild(badge);
        this.animalBadges.set(a.id, badge);
      }
    });
  }

  selectAnimal(animalId, focusCamera = true) {
    this.selectedId = animalId;
    if (!animalId) {
      this.selectionRing.visible = false;
      return;
    }
    const mesh = this.animalMeshes.get(animalId);
    if (mesh) {
      if (focusCamera) {
        this.orbit.goalTarget.set(mesh.position.x, 0.9, mesh.position.z);
        this.orbit.goalRadius = mesh.userData.species === 'ayam' ? 11.5 : 14.0;
      }
      // Peternak walks politely near the animal
      const dir = new THREE.Vector3(0, 0, 1.9);
      this.peternakTarget.set(mesh.position.x + dir.x, 0, mesh.position.z + dir.z);
    }
  }

  resetCamera() {
    this.orbit.goalTarget.set(1.0, 0.8, 0.8);
    this.orbit.goalRadius = 21.5;
    this.orbit.goalPhi = 0.92;
    this.orbit.goalTheta = 0.48;
  }

  triggerCareAction(animalId, particleType = 'heart') {
    const mesh = this.animalMeshes.get(animalId);
    if (!mesh) return;
    this.peternakTarget.set(mesh.position.x + 1.4, 0, mesh.position.z + 1.1);
    this.peternakActionTimer = 1.6;
    this.spawnParticles(particleType, mesh.position.clone().add(new THREE.Vector3(0, mesh.userData.badgeHeight * 0.65, 0)));
  }

  spawnParticles(type, pos) {
    const palette = {
      heart: 0xff5d73,
      feed: 0xe9b44c,
      water: 0x48cae4,
      poison: 0x52b788,
      heal: 0x38d9a9,
      levelup: 0xffd166
    };
    const color = palette[type] || 0xffd166;
    const count = type === 'levelup' ? 28 : 12;
    for (let i = 0; i < count; i++) {
      const geo = type === 'feed'
        ? new THREE.BoxGeometry(0.14, 0.14, 0.14)
        : new THREE.SphereGeometry(type === 'levelup' ? 0.16 : 0.11, 8, 8);
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95 });
      const p = new THREE.Mesh(geo, mat);
      p.position.copy(pos);
      const angle = Math.random() * Math.PI * 2;
      const spd = 1.0 + Math.random() * 2.2;
      this.scene.add(p);
      this.particles.push({
        mesh: p,
        vel: new THREE.Vector3(Math.cos(angle) * spd, 2.2 + Math.random() * 2.5, Math.sin(angle) * spd),
        life: 1.0 + Math.random() * 0.5,
        maxLife: 1.5
      });
    }
  }

  _bindEvents() {
    const el = this.canvas;
    const onResize = () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', onResize);

    const onDown = (x, y) => {
      this.orbit.isDragging = true;
      this.orbit.moved = false;
      this.orbit.lastX = x;
      this.orbit.lastY = y;
    };
    const onMove = (x, y) => {
      if (!this.orbit.isDragging) return;
      const dx = x - this.orbit.lastX;
      const dy = y - this.orbit.lastY;
      if (Math.hypot(dx, dy) > 4) this.orbit.moved = true;
      this.orbit.goalTheta -= dx * 0.0065;
      this.orbit.goalPhi = THREE.MathUtils.clamp(this.orbit.goalPhi - dy * 0.0055, 0.36, 1.32);
      this.orbit.lastX = x;
      this.orbit.lastY = y;
    };
    const onUp = (x, y) => {
      const wasClick = this.orbit.isDragging && !this.orbit.moved;
      this.orbit.isDragging = false;
      if (wasClick) this._handlePick(x, y);
    };

    el.addEventListener('mousedown', (e) => onDown(e.clientX, e.clientY));
    window.addEventListener('mousemove', (e) => onMove(e.clientX, e.clientY));
    window.addEventListener('mouseup', (e) => onUp(e.clientX, e.clientY));
    el.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.orbit.goalRadius = THREE.MathUtils.clamp(this.orbit.goalRadius + e.deltaY * 0.015, 9, 34);
    }, { passive: false });

    el.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) {
        onDown(e.touches[0].clientX, e.touches[0].clientY);
      } else if (e.touches.length === 2) {
        this.orbit.isDragging = false;
        this.orbit.pinchDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
      }
    }, { passive: true });
    el.addEventListener('touchmove', (e) => {
      if (e.touches.length === 1) {
        onMove(e.touches[0].clientX, e.touches[0].clientY);
      } else if (e.touches.length === 2) {
        const d = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        const delta = this.orbit.pinchDist - d;
        this.orbit.goalRadius = THREE.MathUtils.clamp(this.orbit.goalRadius + delta * 0.04, 9, 34);
        this.orbit.pinchDist = d;
      }
    }, { passive: true });
    el.addEventListener('touchend', (e) => {
      if (e.changedTouches.length === 1 && this.orbit.isDragging) {
        onUp(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
      }
    });
  }

  _handlePick(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const meshes = Array.from(this.animalMeshes.values());
    const hits = this.raycaster.intersectObjects(meshes, true);
    if (hits.length > 0) {
      const id = hits[0].object.userData.animalId;
      if (id && this.callbacks.onSelectAnimal) {
        this.callbacks.onSelectAnimal(id);
      }
    }
  }

  _updateCameraImmediate() {
    const { theta, phi, radius, target } = this.orbit;
    this.camera.position.set(
      target.x + radius * Math.sin(phi) * Math.sin(theta),
      target.y + radius * Math.cos(phi),
      target.z + radius * Math.sin(phi) * Math.cos(theta)
    );
    this.camera.lookAt(target);
  }

  start() {
    if (this._running) return;
    this._running = true;
    const loop = () => {
      if (!this._running) return;
      this._raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, this.clock.getDelta());
      this.elapsed += dt;
      this._tick(dt);
      this.renderer.render(this.scene, this.camera);
    };
    loop();
  }

  _tick(dt) {
    // Smooth camera orbit interpolation
    const o = this.orbit;
    const lerpSpeed = Math.min(1, dt * 6);
    o.theta = THREE.MathUtils.lerp(o.theta, o.goalTheta, lerpSpeed);
    o.phi = THREE.MathUtils.lerp(o.phi, o.goalPhi, lerpSpeed);
    o.radius = THREE.MathUtils.lerp(o.radius, o.goalRadius, lerpSpeed);
    o.target.lerp(o.goalTarget, lerpSpeed);
    this._updateCameraImmediate();

    // Subtle pond ripple shimmer
    if (this.waterMesh) {
      this.waterMesh.position.y = 0.095 + Math.sin(this.elapsed * 2.1) * 0.015;
    }

    // Drift clouds
    this.clouds.forEach((c) => {
      c.position.x += c.userData.speed * dt;
      if (c.position.x > 34) c.position.x = -34;
    });

    // Update Peternak movement
    if (this.peternak) {
      const pu = this.peternak.userData;
      const diff = this.peternakTarget.clone().sub(this.peternak.position);
      diff.y = 0;
      const dist = diff.length();
      if (dist > 0.25) {
        diff.normalize();
        const step = Math.min(dist, dt * 3.8);
        this.peternak.position.addScaledVector(diff, step);
        const angle = Math.atan2(diff.x, diff.z);
        this.peternak.rotation.y = angle;
        const swing = Math.sin(this.elapsed * 10) * 0.45;
        pu.leftLeg.rotation.x = swing;
        pu.rightLeg.rotation.x = -swing;
        pu.leftArm.rotation.x = -swing * 0.7;
        pu.rightArm.rotation.x = swing * 0.7;
      } else {
        pu.leftLeg.rotation.x = THREE.MathUtils.lerp(pu.leftLeg.rotation.x, 0, dt * 8);
        pu.rightLeg.rotation.x = THREE.MathUtils.lerp(pu.rightLeg.rotation.x, 0, dt * 8);
        if (this.peternakActionTimer > 0) {
          this.peternakActionTimer -= dt;
          pu.rightArm.rotation.x = -1.6 + Math.sin(this.elapsed * 14) * 0.4;
          pu.leftArm.rotation.x = -0.3;
        } else {
          pu.leftArm.rotation.x = THREE.MathUtils.lerp(pu.leftArm.rotation.x, 0, dt * 8);
          pu.rightArm.rotation.x = THREE.MathUtils.lerp(pu.rightArm.rotation.x, 0, dt * 8);
        }
      }
    }

    // Update animals & floating screen badges
    const w = window.innerWidth;
    const h = window.innerHeight;
    const projVec = new THREE.Vector3();

    this.animalsStateRef.forEach((a) => {
      const mesh = this.animalMeshes.get(a.id);
      if (!mesh) return;
      const u = mesh.userData;
      const zone = ZONES[a.species] || ZONES.sapi;

      if (a.status !== 'dead' && a.status !== 'poisoned') {
        u.waitTimer -= dt;
        const toGoal = u.wanderTarget.clone().sub(mesh.position);
        toGoal.y = 0;
        const dist = toGoal.length();
        if (dist > 0.25) {
          u.isMoving = true;
          toGoal.normalize();
          const speed = a.species === 'ayam' ? 1.15 : 0.72;
          mesh.position.addScaledVector(toGoal, Math.min(dist, speed * dt));
          const targetAngle = Math.atan2(toGoal.x, toGoal.z);
          mesh.rotation.y = targetAngle;
        } else {
          u.isMoving = false;
          if (u.waitTimer <= 0) {
            u.waitTimer = 2.5 + Math.random() * 4.0;
            u.wanderTarget.set(
              zone.center.x + (Math.random() * 2 - 1) * (zone.rx - 0.8),
              0,
              zone.center.z + (Math.random() * 2 - 1) * (zone.rz - 0.8)
            );
          }
        }
      } else {
        u.isMoving = false;
      }

      updateAnimalAnimation(mesh, a, dt, this.elapsed);

      if (this.selectedId === a.id && this.selectionRing) {
        this.selectionRing.visible = true;
        this.selectionRing.position.set(mesh.position.x, 0.06, mesh.position.z);
        const s = u.hitRadius * (0.95 + Math.sin(this.elapsed * 4) * 0.06);
        this.selectionRing.scale.set(s, s, 1);
      }

      // Project floating badge
      const badge = this.animalBadges.get(a.id);
      if (badge) {
        projVec.copy(mesh.position);
        projVec.y += u.badgeHeight;
        projVec.project(this.camera);
        if (projVec.z > 1) {
          badge.style.display = 'none';
        } else {
          const sx = (projVec.x * 0.5 + 0.5) * w;
          const sy = (-projVec.y * 0.5 + 0.5) * h;
          badge.style.display = 'flex';
          badge.style.transform = `translate(-50%, -100%) translate(${sx}px, ${sy}px)`;

          const isDead = a.status === 'dead';
          const isPoisoned = a.status === 'poisoned';
          const needsAttention = !isDead && (isPoisoned || a.health < 55 || a.hunger < 30 || a.hydration < 30);
          badge.className = `animal-badge${isPoisoned ? ' badge-poison' : ''}${isDead ? ' badge-dead' : ''}${this.selectedId === a.id ? ' badge-selected' : ''}`;
          const icon = isDead ? '✝' : isPoisoned ? '☠' : a.harvestReady ? '★' : needsAttention ? '!' : '';
          const hpColor = isDead ? '#6b7280' : isPoisoned ? '#e63946' : a.health > 60 ? '#2b9348' : a.health > 35 ? '#f4a261' : '#e63946';
          badge.innerHTML = `<span class="badge-name">${icon ? `<em>${icon}</em> ` : ''}${a.name}</span><span class="badge-bar"><i style="width:${Math.max(0, Math.round(a.health))}%;background:${hpColor}"></i></span>`;
        }
      }
    });

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        p.mesh.geometry.dispose();
        p.mesh.material.dispose();
        this.particles.splice(i, 1);
      } else {
        p.vel.y -= 4.2 * dt;
        p.mesh.position.addScaledVector(p.vel, dt);
        p.mesh.material.opacity = p.life / p.maxLife;
      }
    }
  }
}
