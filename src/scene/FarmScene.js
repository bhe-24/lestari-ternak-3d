import * as THREE from 'three';
import {
  createAnimalModel,
  updateAnimalAnimation,
  getSpeciesMotion,
  damp,
  dampAngle
} from './AnimalModels.js';
import { growthInfo } from '../data/content.js';
import { audio } from '../game/AudioManager.js';
import { ZONES, NEW_PENS, inPenRect } from './layout.js';
import {
  createModularCharacter,
  applyCharacterAppearance,
  updateCharacterAnimation,
  DEFAULT_CHARACTER
} from './CharacterModel.js';
import { WorldChunkManager, WORLD_STATIONS } from './WorldChunks.js';

export { ZONES };

export class FarmScene {
  constructor(canvas, badgeLayer, callbacks = {}) {
    this.canvas = canvas;
    this.badgeLayer = badgeLayer;
    this.callbacks = callbacks;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x9bd7f2);
    this.scene.fog = new THREE.Fog(0xd4edf8, 24, 52);

    this.camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.2, 110);
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;

    // Smooth third-person orbit camera state
    this.orbit = {
      theta: 0.42,
      phi: 0.94,
      radius: 17.5,
      target: new THREE.Vector3(0, 1.0, 0),
      goalTheta: 0.42,
      goalPhi: 0.94,
      goalRadius: 17.5,
      isDragging: false,
      moved: false,
      lastX: 0,
      lastY: 0,
      pinchDist: 0,
      overviewMode: true,
      charFocus: false,
      savedRadius: 15.5,
      savedPhi: 0.92
    };

    // Free-roaming Peternak state with run/jump/action animation blending
    this.player = {
      velX: 0,
      velZ: 0,
      speed: 5.4,
      runSpeed: 8.6,
      running: false,
      jumpY: 0,
      jumpVel: 0,
      airborne: false,
      justLanded: false,
      joyX: 0,
      joyY: 0,
      walkGoal: null, // THREE.Vector3 | null
      actionName: 'none',
      actionTimer: 0,
      keys: new Set()
    };

    this.settings = {
      quality: 'medium',
      targetFps: 60
    };
    this._frameInterval = 1000 / 60;
    this._lastFrameTime = 0;

    this.coreObstacles = [
      { x: -0.6, z: -7.8, r: 3.4 },  // main barn
      { x: -8.4, z: -0.3, r: 1.8 },  // chicken coop
      { x: 8.8, z: -2.5, r: 2.3 }    // kerbau pond center
    ];

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.groundPlane = null;
    this.animalMeshes = new Map();
    this.animalBadges = new Map();
    this.particles = [];
    this.tempProps = [];
    this.clouds = [];
    this.streamRipples = [];
    this.grassData = [];
    this.grassMesh = null;
    this.grassDummy = new THREE.Object3D();
    this.waterMesh = null;
    this.selectionRing = null;
    this.proximityRing = null;
    this.walkTargetRing = null;
    this.selectedId = null;
    this.lastNearbyKey = '';
    this.lastZoneName = 'Kandang Utama';
    this.lastChunkUpdate = 0;
    this._charConfig = { ...DEFAULT_CHARACTER };

    this.clock = new THREE.Clock();
    this.elapsed = 0;
    this.animalsStateRef = [];

    this._buildLighting();
    this._buildCoreFarm();
    this._buildStreamAndBridge();
    this._buildInteractiveGrass();
    this._buildRings();
    this._buildPeternak();
    this.chunks = new WorldChunkManager(this.scene);
    this._bindEvents();
    this._updateCameraImmediate();

    // Pre-build initial central chunk immediately
    this.chunks.update(this.peternak.position, this.camera, 0.016);

    this._raf = null;
    this._running = false;
  }

  _buildLighting() {
    const hemi = new THREE.HemisphereLight(0xe5f5ff, 0x6f9449, 1.0);
    hemi.position.set(0, 32, 0);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff4d6, 1.8);
    sun.position.set(16, 26, 14);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 65;
    sun.shadow.radius = 3;
    const d = 20;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0005;
    this.sun = sun;
    this.scene.add(sun);
    this.scene.add(sun.target);

    const fill = new THREE.DirectionalLight(0xffdfb0, 0.35);
    fill.position.set(-14, 10, -12);
    this.scene.add(fill);
  }

  _buildCoreFarm() {
    // Seamless large meadow base ground (chunks add organic tint, trees, buildings, hills lazily)
    const groundGeo = new THREE.CircleGeometry(72, 48);
    const groundMat = new THREE.MeshStandardMaterial({ color: 0x6ea84b, roughness: 0.96, metalness: 0.0 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.groundPlane = ground;
    this.scene.add(ground);

    // Core dirt walkways with open crossroad feel
    const pathMat = new THREE.MeshStandardMaterial({ color: 0xc7a272, roughness: 0.96 });
    const mainPath = new THREE.Mesh(new THREE.BoxGeometry(22, 0.04, 2.3), pathMat);
    mainPath.position.set(0.5, 0.02, -0.8);
    mainPath.receiveShadow = true;
    this.scene.add(mainPath);

    const barnPath = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.04, 9.2), pathMat);
    barnPath.position.set(-0.6, 0.022, -5.0);
    barnPath.receiveShadow = true;
    this.scene.add(barnPath);

    const southPath = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.04, 8.2), pathMat);
    southPath.position.set(-6.0, 0.022, 3.2);
    southPath.rotation.y = 0.25;
    southPath.receiveShadow = true;
    this.scene.add(southPath);

    // Enclosure ground patches
    const coopPatch = new THREE.Mesh(
      new THREE.BoxGeometry(7.2, 0.036, 6.6),
      new THREE.MeshStandardMaterial({ color: 0xd9be8a, roughness: 0.95 })
    );
    coopPatch.position.set(-6.2, 0.018, 2.2);
    coopPatch.receiveShadow = true;
    this.scene.add(coopPatch);

    const cowPatch = new THREE.Mesh(
      new THREE.BoxGeometry(8.4, 0.036, 6.2),
      new THREE.MeshStandardMaterial({ color: 0x5f9d3f, roughness: 0.95 })
    );
    cowPatch.position.set(1.5, 0.018, 3.0);
    cowPatch.receiveShadow = true;
    this.scene.add(cowPatch);

    // Kerbau mud wallow / water pond
    const pondRim = new THREE.Mesh(
      new THREE.CylinderGeometry(3.1, 3.35, 0.16, 22),
      new THREE.MeshStandardMaterial({ color: 0x856648, roughness: 0.95 })
    );
    pondRim.position.set(8.8, 0.05, -2.5);
    pondRim.receiveShadow = true;
    this.scene.add(pondRim);

    const pondWater = new THREE.Mesh(
      new THREE.CylinderGeometry(2.65, 2.65, 0.12, 22),
      new THREE.MeshStandardMaterial({
        color: 0x3f8ca8,
        roughness: 0.18,
        metalness: 0.12,
        transparent: true,
        opacity: 0.88
      })
    );
    pondWater.position.set(8.8, 0.1, -2.5);
    pondWater.receiveShadow = true;
    this.waterMesh = pondWater;
    this.scene.add(pondWater);

    // Traditional Barn & Chicken Coop
    this._buildBarn(new THREE.Vector3(-0.6, 0, -7.8));
    this._buildChickenCoop(new THREE.Vector3(-8.4, 0, -0.3));

    // Wooden fences with WIDE open gates so the Peternak walks through smoothly
    this._buildFenceBox(-6.2, 2.2, 7.6, 7.0, 3.0, 'back');
    this._buildFenceBox(1.5, 3.0, 8.8, 6.6, 3.2, 'back');
    this._buildFenceBox(8.0, -2.0, 7.8, 7.0, 3.2, 'left');

    // Feeding troughs & water troughs
    this._buildTrough(-4.2, 0.4, 1.3, false);
    this._buildTrough(0.4, 1.0, 1.8, false);
    this._buildTrough(3.7, 1.3, 1.6, true);
    this._buildTrough(6.3, 0.2, 1.6, false);

    this._buildTrough(-8.2, 5.2, 1.2, true);
    this._buildNewPens();

    // Hay bales
    this._buildHayBale(-4.6, -5.8, 0.25);
    this._buildHayBale(-4.2, -6.9, -0.4);
    this._buildHayBale(4.0, -6.3, 0.5);

    // Soft drifting clouds (attached relative to sky dome so they stay visible while exploring)
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.96 });
    this.cloudGroup = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const cloud = new THREE.Group();
      const puffs = 3 + (i % 2);
      for (let p = 0; p < puffs; p++) {
        const s = 1.4 + (p === 1 ? 0.55 : 0);
        const puff = new THREE.Mesh(new THREE.SphereGeometry(s, 10, 8), cloudMat);
        puff.position.set((p - 1) * 1.6, p === 1 ? 0.45 : 0, (p % 2) * 0.4);
        puff.scale.set(1.2, 0.6, 0.9);
        cloud.add(puff);
      }
      cloud.position.set(-22 + i * 9, 14.5 + (i % 3) * 1.8, -14 - (i % 2) * 10);
      cloud.userData = { speed: 0.35 + (i % 3) * 0.16 };
      this.clouds.push(cloud);
      this.cloudGroup.add(cloud);
    }
    this.scene.add(this.cloudGroup);
  }

  _buildNewPens() {
    NEW_PENS.forEach((pen) => {
      const patch = new THREE.Mesh(
        new THREE.BoxGeometry(pen.w - 0.2, 0.036, pen.d - 0.2),
        new THREE.MeshStandardMaterial({ color: pen.ground, roughness: 0.95 })
      );
      patch.position.set(pen.cx, 0.018, pen.cz);
      patch.receiveShadow = true;
      this.scene.add(patch);
      this._buildFenceBox(pen.cx, pen.cz, pen.w, pen.d, pen.gw, pen.gate);
      pen.troughs.forEach((t) => this._buildTrough(t.x, t.z, t.len, t.water));
      if (pen.pond) {
        const rim = new THREE.Mesh(
          new THREE.CylinderGeometry(pen.pond.r + 0.3, pen.pond.r + 0.38, 0.12, 18),
          new THREE.MeshStandardMaterial({ color: 0x856648, roughness: 0.95 })
        );
        rim.position.set(pen.pond.x, 0.045, pen.pond.z);
        rim.receiveShadow = true;
        const water = new THREE.Mesh(
          new THREE.CylinderGeometry(pen.pond.r, pen.pond.r, 0.1, 18),
          new THREE.MeshStandardMaterial({ color: 0x3f8ca8, roughness: 0.18, metalness: 0.12, transparent: true, opacity: 0.88 })
        );
        water.position.set(pen.pond.x, 0.09, pen.pond.z);
        this.scene.add(rim, water);
      }
    });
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

    [-3.6, 3.6].forEach((x) => {
      [-2.4, 2.4].forEach((z) => {
        const trim = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.9, 0.24), trimMat);
        trim.position.set(x, 1.95, z);
        trim.castShadow = true;
        g.add(trim);
      });
    });

    const roof = new THREE.Mesh(new THREE.ConeGeometry(5.6, 2.6, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.16, 1.0, 0.82);
    roof.position.y = 4.95;
    roof.castShadow = true;
    roof.receiveShadow = true;
    g.add(roof);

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

    [-2.35, 2.35].forEach((x) => {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.9, 0.18), trimMat);
      win.position.set(x, 2.35, 2.42);
      const glass = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.7, 0.2), new THREE.MeshStandardMaterial({ color: 0x364f6b, roughness: 0.3 }));
      glass.position.set(x, 2.35, 2.44);
      g.add(win, glass);
    });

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

  _buildFenceBox(cx, cz, w, d, gateWidth = 3.0, gateSide = 'back') {
    const postMat = new THREE.MeshStandardMaterial({ color: 0x7c532f, roughness: 0.9 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0x9b6b43, roughness: 0.88 });
    const addSegment = (x1, z1, x2, z2) => {
      const dist = Math.hypot(x2 - x1, z2 - z1);
      if (dist < 0.2) return;
      const steps = Math.max(1, Math.round(dist / 2.2));
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const px = x1 + (x2 - x1) * t;
        const pz = z1 + (z2 - z1) * t;
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.02, 0.18), postMat);
        post.position.set(px, 0.51, pz);
        post.castShadow = true;
        this.scene.add(post);
      }
      const midX = (x1 + x2) / 2;
      const midZ = (z1 + z2) / 2;
      const ang = Math.atan2(x2 - x1, z2 - z1);
      [0.36, 0.76].forEach((h) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, dist), railMat);
        rail.position.set(midX, h, midZ);
        rail.rotation.y = ang;
        rail.castShadow = true;
        this.scene.add(rail);
      });
    };

    const hw = w / 2, hd = d / 2;
    const xL = cx - hw, xR = cx + hw, zB = cz - hd, zF = cz + hd;
    if (gateSide === 'front') {
      addSegment(xL, zF, cx - gateWidth / 2, zF);
      addSegment(cx + gateWidth / 2, zF, xR, zF);
    } else {
      addSegment(xL, zF, xR, zF);
    }
    if (gateSide === 'back') {
      addSegment(xL, zB, cx - gateWidth / 2, zB);
      addSegment(cx + gateWidth / 2, zB, xR, zB);
    } else {
      addSegment(xL, zB, xR, zB);
    }
    if (gateSide === 'left') {
      addSegment(xL, zB, xL, cz - gateWidth / 2);
      addSegment(xL, cz + gateWidth / 2, xL, zF);
    } else {
      addSegment(xL, zB, xL, zF);
    }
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
    const fill = new THREE.Mesh(
      new THREE.BoxGeometry(length - 0.16, 0.14, 0.48),
      new THREE.MeshStandardMaterial({ color: isWater ? 0x48a9c5 : 0xdcb454, roughness: isWater ? 0.18 : 0.9 })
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

  _buildRings() {
    this.selectionRing = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.18, 32),
      new THREE.MeshBasicMaterial({ color: 0xffd166, side: THREE.DoubleSide, transparent: true, opacity: 0.92 })
    );
    this.selectionRing.rotation.x = -Math.PI / 2;
    this.selectionRing.position.y = 0.055;
    this.selectionRing.visible = false;
    this.scene.add(this.selectionRing);

    this.proximityRing = new THREE.Mesh(
      new THREE.RingGeometry(1.15, 1.42, 32),
      new THREE.MeshBasicMaterial({ color: 0x38d9a9, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
    );
    this.proximityRing.rotation.x = -Math.PI / 2;
    this.proximityRing.position.y = 0.05;
    this.proximityRing.visible = false;
    this.scene.add(this.proximityRing);

    this.walkTargetRing = new THREE.Mesh(
      new THREE.RingGeometry(0.32, 0.48, 24),
      new THREE.MeshBasicMaterial({ color: 0x2b9348, side: THREE.DoubleSide, transparent: true, opacity: 0.78 })
    );
    this.walkTargetRing.rotation.x = -Math.PI / 2;
    this.walkTargetRing.position.y = 0.048;
    this.walkTargetRing.visible = false;
    this.scene.add(this.walkTargetRing);
  }

  _buildStreamAndBridge() {
    // Gentle sunlit stream running north-south east of the barn toward Perkebunan Hijauan
    const bankMat = new THREE.MeshStandardMaterial({ color: 0x9e835c, roughness: 0.95 });
    const streamMat = new THREE.MeshStandardMaterial({
      color: 0x43a1c2,
      roughness: 0.16,
      metalness: 0.14,
      transparent: true,
      opacity: 0.88
    });

    const bank = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.06, 28), bankMat);
    bank.position.set(13.8, 0.015, 0.5);
    bank.receiveShadow = true;
    this.scene.add(bank);

    const water = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.05, 27.6), streamMat);
    water.position.set(13.8, 0.045, 0.5);
    water.receiveShadow = true;
    this.scene.add(water);

    // Animated water foam/shimmer strips flowing smoothly downstream
    const rippleMat = new THREE.MeshBasicMaterial({ color: 0xe6f8ff, transparent: true, opacity: 0.45 });
    for (let i = 0; i < 8; i++) {
      const r = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.015, 0.24), rippleMat);
      r.position.set(13.8 + (i % 2 === 0 ? -0.42 : 0.42), 0.08, -12 + i * 3.4);
      r.userData = { speed: 1.8 + (i % 3) * 0.25 };
      this.streamRipples.push(r);
      this.scene.add(r);
    }

    // Charming wooden footbridge crossing at the main path (z = -0.8)
    const bridge = new THREE.Group();
    bridge.position.set(13.8, 0, -0.8);
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.88 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0x6f451f, roughness: 0.9 });
    for (let i = -4; i <= 4; i++) {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 2.5), woodMat);
      const arcY = 0.24 + (1 - Math.abs(i) / 4) * 0.18;
      plank.position.set(i * 0.48, arcY, 0);
      plank.castShadow = true;
      plank.receiveShadow = true;
      bridge.add(plank);
    }
    [-1.12, 1.12].forEach((zSide) => {
      [-1.7, 0, 1.7].forEach((xPost) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.95, 0.14), railMat);
        post.position.set(xPost, 0.62, zSide);
        post.castShadow = true;
        bridge.add(post);
      });
      const rail = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.1, 0.12), railMat);
      rail.position.set(0, 1.0, zSide);
      rail.castShadow = true;
      bridge.add(rail);
    });
    this.scene.add(bridge);
  }

  _buildInteractiveGrass() {
    // Low-draw-call InstancedMesh grass tufts swaying in wind and reacting to Peternak footsteps
    const count = 220;
    const geo = new THREE.ConeGeometry(0.1, 0.46, 4);
    geo.translate(0, 0.23, 0);
    const mat = new THREE.MeshStandardMaterial({ color: 0x4ea043, roughness: 0.9, metalness: 0.0 });
    const mesh = new THREE.InstancedMesh(geo, mat, count);
    mesh.receiveShadow = true;

    let placed = 0;
    let seed = 42;
    const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

    while (placed < count) {
      const gx = (rand() - 0.5) * 44;
      const gz = (rand() - 0.5) * 38;
      // Keep dirt paths, pond, barn, and stream clear
      if (Math.abs(gz + 0.8) < 2.2) continue;
      if (Math.abs(gx - 13.8) < 2.4) continue;
      if (Math.hypot(gx + 0.6, gz + 7.8) < 5.2) continue;
      if (Math.hypot(gx - 8.8, gz + 2.5) < 3.8) continue;
      if (inPenRect(gx, gz, 0.4)) continue;
      const scale = 0.72 + rand() * 0.68;
      const phase = rand() * Math.PI * 2;
      this.grassData.push({ x: gx, z: gz, scale, phase, bendX: 0, bendZ: 0 });
      this.grassDummy.position.set(gx, 0, gz);
      this.grassDummy.scale.set(1, scale, 1);
      this.grassDummy.rotation.set(0, rand() * Math.PI, 0);
      this.grassDummy.updateMatrix();
      mesh.setMatrixAt(placed, this.grassDummy.matrix);
      placed += 1;
    }
    mesh.instanceMatrix.needsUpdate = true;
    this.grassMesh = mesh;
    this.scene.add(mesh);
  }

  _buildPeternak() {
    this.peternak = createModularCharacter(this._charConfig);
    this.peternak.position.set(-0.6, 0, -1.2);
    this.scene.add(this.peternak);
  }

  updateCharacterAppearance(config) {
    this._charConfig = { ...DEFAULT_CHARACTER, ...config };
    if (this.peternak) applyCharacterAppearance(this.peternak, this._charConfig);
  }

  setCharacterFocus(enabled) {
    this.orbit.charFocus = enabled;
    if (enabled) {
      this.orbit.savedRadius = this.orbit.goalRadius;
      this.orbit.savedPhi = this.orbit.goalPhi;
      this.orbit.goalRadius = 5.4;
      this.orbit.goalPhi = 1.24;
      this.orbit.goalTheta = this.peternak.rotation.y + 0.15;
    } else {
      this.orbit.goalRadius = this.orbit.savedRadius || 15.5;
      this.orbit.goalPhi = this.orbit.savedPhi || 0.92;
    }
  }

  setRunning(flag) {
    this.player.running = !!flag;
  }

  jump() {
    if (this.orbit.overviewMode || this.player.airborne) return false;
    this.player.airborne = true;
    this.player.jumpVel = 6.2;
    audio.play('jump');
    this.spawnParticles('feed', this.peternak.position.clone().add(new THREE.Vector3(0, 0.15, 0)));
    return true;
  }

  playCharacterAction(action = 'pet', duration = 1.35) {
    this.player.actionName = action;
    this.player.actionTimer = duration;
  }

  applyQualitySettings({ quality = 'medium', targetFps = 60 }) {
    this.settings = { quality, targetFps };
    this._frameInterval = 1000 / (targetFps === 30 ? 30 : 60);
    const dpr = window.devicePixelRatio || 1;
    if (quality === 'low') {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
      this.scene.fog = new THREE.Fog(0xd4edf8, 18, 38);
      if (this.grassMesh) this.grassMesh.visible = false;
      this.chunks.setSightDistance(30);
    } else if (quality === 'high') {
      this.renderer.setPixelRatio(Math.min(dpr, 2));
      this.renderer.shadowMap.enabled = true;
      this.scene.fog = new THREE.Fog(0xd4edf8, 28, 64);
      if (this.grassMesh) this.grassMesh.visible = true;
      this.chunks.setSightDistance(52);
    } else {
      this.renderer.setPixelRatio(Math.min(dpr, 1.5));
      this.renderer.shadowMap.enabled = true;
      this.scene.fog = new THREE.Fog(0xd4edf8, 24, 52);
      if (this.grassMesh) this.grassMesh.visible = true;
      this.chunks.setSightDistance(44);
    }
    this.sun.castShadow = this.renderer.shadowMap.enabled;
  }

  setOverviewMode(enabled) {
    this.orbit.overviewMode = enabled;
    if (!enabled) {
      this.orbit.goalRadius = 15.5;
      this.orbit.goalPhi = 0.92;
    } else {
      this.orbit.goalRadius = 21.5;
      this.orbit.goalPhi = 0.92;
    }
  }

  setJoystickInput(jx, jy) {
    this.player.joyX = jx;
    this.player.joyY = jy;
    if (Math.hypot(jx, jy) > 0.08) {
      this.player.walkGoal = null;
      this.walkTargetRing.visible = false;
    }
  }

  guidePeternakTo(x, z) {
    this.player.walkGoal = new THREE.Vector3(
      THREE.MathUtils.clamp(x, -48, 48),
      0,
      THREE.MathUtils.clamp(z, -48, 48)
    );
    this.walkTargetRing.position.set(this.player.walkGoal.x, 0.048, this.player.walkGoal.z);
    this.walkTargetRing.visible = true;
  }

  guideToAnimal(animalId) {
    const mesh = this.animalMeshes.get(animalId);
    if (!mesh) return;
    this.selectedId = animalId;
    this.guidePeternakTo(mesh.position.x, mesh.position.z + 1.85);
  }

  guideToStation(stationId) {
    const st = WORLD_STATIONS.find((s) => s.id === stationId);
    if (!st) return;
    this.guidePeternakTo(st.x, st.z);
  }

  zoomBy(delta) {
    this.orbit.goalRadius = THREE.MathUtils.clamp(this.orbit.goalRadius + delta, 7.5, 29);
  }

  resetCamera() {
    this.orbit.goalTheta = 0.42;
    this.orbit.goalPhi = 0.92;
    this.orbit.goalRadius = 15.5;
  }

  syncAnimals(animals) {
    this.animalsStateRef = animals;
    const aliveIds = new Set(animals.map((a) => a.id));

    for (const [id, mesh] of this.animalMeshes.entries()) {
      if (!aliveIds.has(id)) {
        this.scene.remove(mesh);
        this.animalMeshes.delete(id);
        const badge = this.animalBadges.get(id);
        if (badge) badge.remove();
        this.animalBadges.delete(id);
      }
    }

    animals.forEach((a, idx) => {
      if (!this.animalMeshes.has(a.id)) {
        const mesh = createAnimalModel(a.species, a.variant);
        const zone = ZONES[a.species] || ZONES.sapi;
        const spreadX = a.homeOffset?.x ?? ((idx % 3) - 1) * 1.6;
        const spreadZ = a.homeOffset?.z ?? (Math.floor(idx / 3) - 0.5) * 1.6;
        mesh.position.set(
          THREE.MathUtils.clamp(zone.center.x + spreadX, zone.center.x - zone.rx + 0.6, zone.center.x + zone.rx - 0.6),
          0,
          THREE.MathUtils.clamp(zone.center.z + spreadZ, zone.center.z - zone.rz + 0.6, zone.center.z + zone.rz - 0.6)
        );
        mesh.rotation.y = Math.random() * Math.PI * 2;
        mesh.userData.animalId = a.id;
        mesh.userData.animSeed = idx * 1.7;
        if (a.species === 'ayam' || a.species === 'bebek') mesh.userData.baseBadge += (idx % 2) * 0.42;
        mesh.userData.badgeHeight = mesh.userData.baseBadge;
        mesh.userData.ai = {
          state: 'idle',
          timer: 1 + Math.random() * 2.5,
          target: mesh.position.clone(),
          face: null,
          alertT: 0,
          soundPos: null,
          voiceT: 6 + Math.random() * 30
        };
        a.activity = 'idle';
        mesh.traverse((child) => { child.userData.animalId = a.id; });
        this.scene.add(mesh);
        this.animalMeshes.set(a.id, mesh);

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

  selectAnimal(animalId) {
    this.selectedId = animalId;
    if (!animalId) {
      this.selectionRing.visible = false;
    }
  }

  _disposeProp(prop) {
    if (!prop) return;
    this.scene.remove(prop);
    prop.traverse((c) => {
      if (c.isMesh) {
        c.geometry?.dispose();
        c.material?.dispose();
      }
    });
    const idx = this.tempProps.indexOf(prop);
    if (idx !== -1) this.tempProps.splice(idx, 1);
  }

  _spawnCareProp(animalMesh, zone, isWater) {
    const g = new THREE.Group();
    const bowlMat = new THREE.MeshStandardMaterial({ color: 0x7c532f, roughness: 0.9 });
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.25, 0.16, 12), bowlMat);
    bowl.position.y = 0.08;
    const fill = new THREE.Mesh(
      isWater ? new THREE.CylinderGeometry(0.27, 0.27, 0.06, 12) : new THREE.SphereGeometry(0.25, 10, 8),
      new THREE.MeshStandardMaterial({ color: isWater ? 0x48cae4 : 0xe9b44c, roughness: isWater ? 0.2 : 0.88 })
    );
    fill.position.y = isWater ? 0.14 : 0.18;
    if (!isWater) fill.scale.set(1.05, 0.52, 1.05);
    g.add(bowl, fill);

    const dx = this.peternak.position.x - animalMesh.position.x;
    const dz = this.peternak.position.z - animalMesh.position.z;
    const d = Math.hypot(dx, dz);
    const dirX = d > 0.2 && d < 6 ? dx / d : Math.sin(animalMesh.rotation.y);
    const dirZ = d > 0.2 && d < 6 ? dz / d : Math.cos(animalMesh.rotation.y);
    const px = animalMesh.position.x + dirX * 1.15;
    const pz = animalMesh.position.z + dirZ * 1.15;
    g.position.set(px, 0, pz);
    this._clampToZone(g.position, zone, 0.55);
    this.scene.add(g);
    this.tempProps.push(g);
    return g;
  }

  triggerCareAction(animalId, particleType = 'heart') {
    const mesh = this.animalMeshes.get(animalId);
    if (!mesh) return;
    const a = this.animalsStateRef.find((x) => x.id === animalId);
    const zone = ZONES[a?.species] || ZONES.sapi;

    // Arahkan Peternak ke hewan bila berdiri dekat
    const distToPlayer = Math.hypot(mesh.position.x - this.peternak.position.x, mesh.position.z - this.peternak.position.z);
    if (distToPlayer > 0.2 && distToPlayer < 6.0 && !this.orbit.charFocus) {
      this.peternak.rotation.y = Math.atan2(mesh.position.x - this.peternak.position.x, mesh.position.z - this.peternak.position.z);
    }

    const animMap = {
      heart: 'pet',
      feed: 'feed',
      water: 'feed',
      heal: 'pet',
      groom: 'pet',
      levelup: 'greeting',
      poison: 'greeting'
    };
    this.playCharacterAction(animMap[particleType] || 'pet', 1.35);

    const u = mesh.userData;
    if (particleType === 'feed' || particleType === 'water') {
      if (u.forced?.prop) this._disposeProp(u.forced.prop);
      const isWater = particleType === 'water';
      const prop = this._spawnCareProp(mesh, zone, isWater);
      u.forced = {
        act: 'walkToProp',
        nextAct: isWater ? 'drink' : 'eat',
        target: prop.position.clone(),
        prop,
        walkT: 2.2,
        eatT: 3.2,
        partT: 0.45
      };
    } else if (particleType === 'heart' || particleType === 'groom') {
      u.react = particleType === 'groom' ? 2.1 : 1.9;
      if (u.ai) u.ai.face = { x: this.peternak.position.x, z: this.peternak.position.z };
    } else if (particleType === 'poison') {
      if (u.forced?.prop) this._disposeProp(u.forced.prop);
      u.forced = null;
      u.ai.state = 'idle';
    }
    this.emitSound(mesh.position.x, mesh.position.z, 0.7, mesh);
    this.spawnParticles(particleType, mesh.position.clone().add(new THREE.Vector3(0, mesh.userData.badgeHeight * 0.65, 0)));
  }

  // Suara di dunia: hewan sekitar menoleh/waspada (hewan pemalu menjauh).
  emitSound(x, z, loud = 1, exceptMesh = null) {
    this.animalMeshes.forEach((m) => {
      if (m === exceptMesh) return;
      const d = Math.hypot(m.position.x - x, m.position.z - z);
      if (d < 9 * loud && m.userData.ai) {
        m.userData.ai.alertT = 1.2 + Math.random() * 0.8;
        m.userData.ai.soundPos = { x, z };
      }
    });
  }

  animalVoice(animalId) {
    const mesh = this.animalMeshes.get(animalId);
    const a = this.animalsStateRef.find((x) => x.id === animalId);
    if (!mesh || !a || a.status === 'dead') return;
    audio.playAnimalSound(a.species, { x: mesh.position.x, z: mesh.position.z, growthT: a.growthT ?? 1 });
    mesh.userData.react = Math.max(mesh.userData.react || 0, 0.7);
    this.emitSound(mesh.position.x, mesh.position.z, 0.6, mesh);
  }

  _clampToZone(v, zone, margin = 0.45) {
    v.x = THREE.MathUtils.clamp(v.x, zone.center.x - zone.rx + margin, zone.center.x + zone.rx - margin);
    v.z = THREE.MathUtils.clamp(v.z, zone.center.z - zone.rz + margin, zone.center.z + zone.rz - margin);
    return v;
  }

  // Otak sederhana hewan (FSM): wander, cari makan/minum, istirahat/tidur, mengikuti Peternak,
  // mendatangi teman, bermain, bereaksi pada suara. Kepribadian menggeser bobot keputusan.
  _animalAI(a, mesh, u, zone, dt) {
    const ai = u.ai;
    const pp = this.peternak.position;
    const mo = getSpeciesMotion(a.species);
    const trait = a.trait || 'calm';
    const dPlayer = Math.hypot(pp.x - mesh.position.x, pp.z - mesh.position.z);
    const g = a.growthT ?? 1;

    let spd = mo.max * (0.55 + 0.45 * g);
    if (a.status === 'sick' || a.health < 45) spd *= 0.45;
    else if (a.energy < 25) spd *= 0.7;
    if (trait === 'active') spd *= 1.2;
    else if (trait === 'calm') spd *= 0.8;
    else if (trait === 'playful') spd *= 1.1;

    const out = { ax: 0, az: 0, face: null };

    // Reaksi paksa dari perawatan: mendekati pakan/minum 3D lalu makan/minum
    if (u.forced) {
      const f = u.forced;
      if (f.act === 'walkToProp') {
        const dx = f.target.x - mesh.position.x;
        const dz = f.target.z - mesh.position.z;
        const d = Math.hypot(dx, dz);
        f.walkT -= dt;
        if (d > 0.68 && f.walkT > 0) {
          out.ax = (dx / d) * Math.max(0.75, spd * 1.15);
          out.az = (dz / d) * Math.max(0.75, spd * 1.15);
          a.activity = 'walk';
        } else {
          f.act = f.nextAct;
        }
        ai.state = 'forced';
        ai.timer = 0.4;
        return out;
      }
      if (f.eatT > 0) {
        f.eatT -= dt;
        f.partT -= dt;
        a.activity = f.act;
        if (f.target) out.face = { x: f.target.x, z: f.target.z };
        if (f.partT <= 0 && f.target) {
          f.partT = 0.7;
          this.spawnParticles(f.act === 'drink' ? 'water' : 'feed', f.target.clone().add(new THREE.Vector3(0, 0.25, 0)));
        }
        ai.state = 'forced';
        ai.timer = 0.4;
        return out;
      }
      if (f.prop) this._disposeProp(f.prop);
      u.forced = null;
      ai.state = 'idle';
    }
    if (ai.state === 'forced') ai.state = 'idle';

    // Suara mengejutkan / menarik perhatian
    if (ai.alertT > 0) {
      ai.alertT -= dt;
      if (ai.soundPos) out.face = ai.soundPos;
      const shyFlee = trait === 'shy' && (a.bond ?? 0) < 55 && ai.soundPos;
      if (shyFlee) {
        const dx = mesh.position.x - ai.soundPos.x;
        const dz = mesh.position.z - ai.soundPos.z;
        const dd = Math.max(0.1, Math.hypot(dx, dz));
        out.ax = (dx / dd) * spd * 1.2;
        out.az = (dz / dd) * spd * 1.2;
        a.activity = 'walk';
      } else {
        a.activity = 'alert';
      }
      if (ai.state === 'sleep') ai.state = 'idle';
      return out;
    }

    // Tidur
    if (ai.state === 'sleep') {
      a.activity = 'sleep';
      if (a.energy > 88 || dPlayer < 1.6 || a.hunger < 12) {
        ai.state = 'idle';
        ai.timer = 1.0;
        a.activity = 'idle';
      }
      return out;
    }

    // Hewan pemalu menjaga jarak
    if (trait === 'shy' && (a.bond ?? 0) < 55 && dPlayer < 3.0 && a.status !== 'poisoned') {
      const dx = mesh.position.x - pp.x;
      const dz = mesh.position.z - pp.z;
      const dd = Math.max(0.1, Math.hypot(dx, dz));
      out.ax = (dx / dd) * spd * 1.15;
      out.az = (dz / dd) * spd * 1.15;
      out.face = { x: pp.x, z: pp.z };
      a.activity = 'walk';
      ai.state = 'idle';
      ai.timer = 0.6;
      return out;
    }

    const toTarget = () => {
      const dx = ai.target.x - mesh.position.x;
      const dz = ai.target.z - mesh.position.z;
      return { dx, dz, d: Math.hypot(dx, dz) };
    };
    const setTarget = (x, z) => {
      ai.target.set(x, 0, z);
      this._clampToZone(ai.target, zone);
    };
    const randomPoint = () => {
      setTarget(
        zone.center.x + (Math.random() * 2 - 1) * (zone.rx - 0.7),
        zone.center.z + (Math.random() * 2 - 1) * (zone.rz - 0.7)
      );
    };

    ai.timer -= dt;

    switch (ai.state) {
      case 'eat':
      case 'drink': {
        a.activity = ai.state;
        out.face = ai.face;
        if (ai.timer <= 0) { ai.state = 'idle'; ai.timer = 1.5 + Math.random() * 2; }
        return out;
      }
      case 'goFeed':
      case 'goWater':
      case 'wander':
      case 'visit':
      case 'play':
      case 'follow': {
        if (ai.state === 'follow') {
          setTarget(pp.x, pp.z);
          const dd = toTarget().d;
          if (dd < 2.1 || dPlayer > 13) {
            a.activity = 'idle';
            out.face = { x: pp.x, z: pp.z };
            if (ai.timer <= 0 || dPlayer > 13) { ai.state = 'idle'; ai.timer = 1.5; }
            return out;
          }
        }
        const { dx, dz, d } = toTarget();
        const arrive = ai.state === 'play' ? 0.5 : 0.35;
        if (d > arrive) {
          const k = ai.state === 'play' ? 1.15 : ai.state === 'follow' ? 1.1 : 1;
          out.ax = (dx / d) * spd * k;
          out.az = (dz / d) * spd * k;
          a.activity = ai.state === 'play' ? 'play' : 'walk';
          if (ai.state === 'play' && ai.timer <= 0) { ai.state = 'idle'; ai.timer = 1; }
          return out;
        }
        // tiba
        if (ai.state === 'goFeed') {
          ai.state = 'eat';
          ai.timer = 4 + Math.random() * 3;
          ai.face = zone.feed.look;
        } else if (ai.state === 'goWater') {
          ai.state = 'drink';
          ai.timer = 3 + Math.random() * 2.5;
          ai.face = zone.water.look;
        } else {
          ai.state = 'idle';
          ai.timer = (trait === 'active' ? 1 : trait === 'calm' ? 5 : 2.5) + Math.random() * 3;
        }
        a.activity = 'idle';
        return out;
      }
      default:
        break;
    }

    // idle: tunggu lalu putuskan aktivitas berikutnya
    a.activity = 'idle';
    if (trait === 'curious' && dPlayer < 10) out.face = { x: pp.x, z: pp.z };
    if (ai.timer > 0) return out;

    const r = Math.random();
    const bondBoost = (a.bond ?? 0) > 60 ? 0.2 : 0;
    if (a.energy < 28) {
      ai.state = 'sleep';
      a.activity = 'sleep';
      return out;
    }
    if (a.hunger < 45 && r < 0.75) {
      ai.state = 'goFeed';
      ai.target.copy(zone.feed.stand);
      return out;
    }
    if (a.hydration < 45 && r < 0.75) {
      ai.state = 'goWater';
      ai.target.copy(zone.water.stand);
      return out;
    }
    if (trait === 'friendly' && dPlayer < 10 && r < 0.5 + bondBoost) {
      ai.state = 'follow';
      ai.timer = 8 + Math.random() * 6;
      return out;
    }
    if (trait === 'curious' && dPlayer < 10 && r < 0.4) {
      ai.state = 'visit';
      setTarget(pp.x, pp.z);
      return out;
    }
    if ((trait === 'playful' || trait === 'friendly') && r < 0.32) {
      // mendekati teman satu kandang
      const mates = this.animalsStateRef.filter((o) => o.id !== a.id && o.status !== 'dead' && ZONES[o.species] === zone);
      if (mates.length) {
        const mate = mates[Math.floor(Math.random() * mates.length)];
        const mm = this.animalMeshes.get(mate.id);
        if (mm) {
          ai.state = trait === 'playful' ? 'play' : 'visit';
          ai.timer = 3.5;
          setTarget(mm.position.x + (Math.random() - 0.5) * 0.9, mm.position.z + (Math.random() - 0.5) * 0.9);
          return out;
        }
      }
    }
    if (trait === 'playful' && r < 0.5) {
      ai.state = 'play';
      ai.timer = 3.0;
      randomPoint();
      return out;
    }
    if (trait === 'calm' && a.energy < 60 && r < 0.4) {
      ai.state = 'sleep';
      a.activity = 'sleep';
      return out;
    }
    if (a.hunger < 75 && r < 0.3) {
      ai.state = 'goFeed';
      ai.target.copy(zone.feed.stand);
      return out;
    }
    if (a.hydration < 75 && r < 0.4) {
      ai.state = 'goWater';
      ai.target.copy(zone.water.stand);
      return out;
    }
    ai.state = 'wander';
    randomPoint();
    return out;
  }

  spawnParticles(type, pos) {
    const palette = {
      heart: 0xff5d73,
      feed: 0xe9b44c,
      water: 0x48cae4,
      poison: 0x52b788,
      heal: 0x38d9a9,
      groom: 0xcdeaff,
      levelup: 0xffd166
    };
    const color = palette[type] || 0xffd166;
    const count = type === 'levelup' ? 24 : 10;
    for (let i = 0; i < count; i++) {
      const geo = type === 'feed'
        ? new THREE.BoxGeometry(0.13, 0.13, 0.13)
        : new THREE.SphereGeometry(type === 'levelup' ? 0.15 : 0.1, 8, 8);
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95 });
      const p = new THREE.Mesh(geo, mat);
      p.position.copy(pos);
      const angle = Math.random() * Math.PI * 2;
      const spd = 0.9 + Math.random() * 2.0;
      this.scene.add(p);
      this.particles.push({
        mesh: p,
        vel: new THREE.Vector3(Math.cos(angle) * spd, 2.0 + Math.random() * 2.2, Math.sin(angle) * spd),
        life: 0.95 + Math.random() * 0.45,
        maxLife: 1.4
      });
    }
  }

  _bindEvents() {
    const el = this.canvas;
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });

    // Keyboard WASD / Arrow movement
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) {
        this.player.keys.add(e.code);
        this.player.walkGoal = null;
        this.walkTargetRing.visible = false;
      }
    });
    window.addEventListener('keyup', (e) => {
      this.player.keys.delete(e.code);
    });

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
      this.orbit.goalTheta -= dx * 0.0058;
      this.orbit.goalPhi = THREE.MathUtils.clamp(this.orbit.goalPhi - dy * 0.0048, 0.42, 1.3);
      this.orbit.lastX = x;
      this.orbit.lastY = y;
    };
    const onUp = (x, y) => {
      const wasClick = this.orbit.isDragging && !this.orbit.moved;
      this.orbit.isDragging = false;
      if (wasClick) this._handleTap(x, y);
    };

    el.addEventListener('mousedown', (e) => onDown(e.clientX, e.clientY));
    window.addEventListener('mousemove', (e) => onMove(e.clientX, e.clientY));
    window.addEventListener('mouseup', (e) => onUp(e.clientX, e.clientY));
    el.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.zoomBy(e.deltaY * 0.012);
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
        this.zoomBy((this.orbit.pinchDist - d) * 0.036);
        this.orbit.pinchDist = d;
      }
    }, { passive: true });
    el.addEventListener('touchend', (e) => {
      if (e.changedTouches.length === 1 && this.orbit.isDragging) {
        onUp(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
      }
    });
  }

  _handleTap(clientX, clientY) {
    if (this.orbit.overviewMode) return;
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);

    // 1. Check animals first -> walk smoothly toward clicked animal
    const hits = this.raycaster.intersectObjects(Array.from(this.animalMeshes.values()), true);
    if (hits.length > 0) {
      const id = hits[0].object.userData.animalId;
      if (id) {
        this.guideToAnimal(id);
        if (this.callbacks.onSelectAnimal) this.callbacks.onSelectAnimal(id);
        return;
      }
    }

    // 2. Otherwise walk directly to tapped spot on ground!
    if (this.groundPlane) {
      const gHits = this.raycaster.intersectObject(this.groundPlane, false);
      if (gHits.length > 0) {
        this.guidePeternakTo(gHits[0].point.x, gHits[0].point.z);
      }
    }
  }

  _resolveObstacles(pos) {
    const all = [...this.coreObstacles, ...this.chunks.getObstacles()];
    for (const o of all) {
      const dx = pos.x - o.x;
      const dz = pos.z - o.z;
      const dist = Math.hypot(dx, dz);
      const minDist = o.r + 0.55;
      if (dist > 0.001 && dist < minDist) {
        const push = minDist - dist;
        pos.x += (dx / dist) * push;
        pos.z += (dz / dist) * push;
      }
    }
    pos.x = THREE.MathUtils.clamp(pos.x, -49, 49);
    pos.z = THREE.MathUtils.clamp(pos.z, -49, 49);
  }

  _updateCameraImmediate() {
    const { theta, phi, radius, target } = this.orbit;
    let cx = target.x + radius * Math.sin(phi) * Math.sin(theta);
    let cy = Math.max(1.15, target.y + radius * Math.cos(phi));
    let cz = target.z + radius * Math.sin(phi) * Math.cos(theta);

    // Lightweight anti-clip: keep camera gently pulled clear of main barn/solid landmarks
    if (!this.orbit.overviewMode) {
      const solidWalls = [...this.coreObstacles.slice(0, 2), ...this.chunks.getObstacles()];
      for (const o of solidWalls) {
        const dx = cx - o.x;
        const dz = cz - o.z;
        const dist = Math.hypot(dx, dz);
        const padR = o.r + 0.9;
        if (dist > 0.01 && dist < padR && cy < 4.5) {
          cy = Math.max(cy, 4.6);
        }
      }
    }

    this.camera.position.set(cx, cy, cz);
    this.camera.lookAt(target);
  }

  getDebugStats() {
    return {
      player: { x: +this.peternak.position.x.toFixed(1), z: +this.peternak.position.z.toFixed(1) },
      zone: this.lastZoneName,
      quality: this.settings.quality,
      targetFps: this.settings.targetFps,
      animalCount: this.animalsStateRef.length,
      species: [...new Set(this.animalsStateRef.map((a) => a.species))],
      chunks: this.chunks.getStats()
    };
  }

  _getSurfaceAt(x, z) {
    // Footbridge across stream
    if (Math.abs(x - 13.8) < 2.2 && Math.abs(z + 0.8) < 1.3) return 'wood';
    // Dirt walkways & chicken coop patch
    if (Math.abs(z + 0.8) < 1.3 && x > -11 && x < 12) return 'dirt';
    if (Math.abs(x + 0.6) < 1.4 && z > -9.6 && z < -0.2) return 'dirt';
    if (Math.abs(x + 6.2) < 3.6 && Math.abs(z - 2.2) < 3.3) return 'dirt';
    return 'grass';
  }

  start() {
    if (this._running) return;
    this._running = true;
    const loop = (now = performance.now()) => {
      if (!this._running) return;
      this._raf = requestAnimationFrame(loop);
      if (now - this._lastFrameTime < this._frameInterval - 1) return;
      this._lastFrameTime = now;
      const dt = Math.min(0.05, this.clock.getDelta());
      this.elapsed += dt;
      this._tick(dt);
      this.renderer.render(this.scene, this.camera);
    };
    loop();
  }

  _tick(dt) {
    // 1. Gather movement input (joystick + keyboard) mapped relative to camera yaw
    let ix = this.player.joyX;
    let iy = this.player.joyY;
    if (this.player.keys.has('KeyW') || this.player.keys.has('ArrowUp')) iy -= 1;
    if (this.player.keys.has('KeyS') || this.player.keys.has('ArrowDown')) iy += 1;
    if (this.player.keys.has('KeyA') || this.player.keys.has('ArrowLeft')) ix -= 1;
    if (this.player.keys.has('KeyD') || this.player.keys.has('ArrowRight')) ix += 1;

    const inputLen = Math.hypot(ix, iy);
    const activeSpeed = this.player.running ? this.player.runSpeed : this.player.speed;
    let wantVx = 0;
    let wantVz = 0;

    if (!this.orbit.overviewMode && !this.orbit.charFocus && inputLen > 0.06) {
      const clampLen = Math.min(1, inputLen);
      const nx = ix / inputLen;
      const ny = iy / inputLen;
      const sinT = Math.sin(this.orbit.theta);
      const cosT = Math.cos(this.orbit.theta);
      wantVx = (nx * cosT + ny * sinT) * activeSpeed * clampLen;
      wantVz = (-nx * sinT + ny * cosT) * activeSpeed * clampLen;
      this.player.walkGoal = null;
      this.walkTargetRing.visible = false;
    } else if (!this.orbit.overviewMode && !this.orbit.charFocus && this.player.walkGoal) {
      const dx = this.player.walkGoal.x - this.peternak.position.x;
      const dz = this.player.walkGoal.z - this.peternak.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.4) {
        const spd = dist < 1.8 ? activeSpeed * (dist / 1.8) : activeSpeed;
        wantVx = (dx / dist) * Math.max(1.2, spd);
        wantVz = (dz / dist) * Math.max(1.2, spd);
      } else {
        this.player.walkGoal = null;
        this.walkTargetRing.visible = false;
      }
    }

    // Smooth exponential velocity damping
    this.player.velX = damp(this.player.velX, wantVx, 8.5, dt);
    this.player.velZ = damp(this.player.velZ, wantVz, 8.5, dt);
    this.peternak.position.x += this.player.velX * dt;
    this.peternak.position.z += this.player.velZ * dt;
    this._resolveObstacles(this.peternak.position);

    // Real jump physics with gravity & landing squash feedback
    this.player.justLanded = false;
    if (this.player.airborne) {
      this.player.jumpVel -= 18.0 * dt;
      this.player.jumpY += this.player.jumpVel * dt;
      if (this.player.jumpY <= 0) {
        this.player.jumpY = 0;
        this.player.jumpVel = 0;
        this.player.airborne = false;
        this.player.justLanded = true;
      }
    }

    const curSpeed = Math.hypot(this.player.velX, this.player.velZ);
    if (curSpeed > 0.25 && !this.orbit.charFocus) {
      const targetAngle = Math.atan2(this.player.velX, this.player.velZ);
      this.peternak.rotation.y = dampAngle(this.peternak.rotation.y, targetAngle, 10.5, dt);
    }

    // Sync footsteps & landing sound with locomotion + notify nearby animals
    const ppx = this.peternak.position.x;
    const ppz = this.peternak.position.z;
    if (this.player.justLanded) {
      audio.playFootstep(this._getSurfaceAt(ppx, ppz), true);
      this.emitSound(ppx, ppz, 0.85);
    }
    if (!this.orbit.overviewMode && !this.player.airborne && curSpeed > 0.35) {
      this.player.stepDist = (this.player.stepDist || 0) + curSpeed * dt;
      const stepStride = this.player.running && curSpeed > 4.2 ? 1.75 : 1.35;
      if (this.player.stepDist >= stepStride) {
        this.player.stepDist -= stepStride;
        audio.playFootstep(this._getSurfaceAt(ppx, ppz), this.player.running && curSpeed > 4.2);
        if (this.player.running && curSpeed > 5.0 && Math.random() < 0.35) {
          this.emitSound(ppx, ppz, 0.65);
        }
      }
    } else if (curSpeed <= 0.35) {
      this.player.stepDist = 0.7;
    }

    // Spatial audio listener & stream/pond proximity ambience
    audio.setListener(ppx, ppz, this.orbit.theta);
    const streamZ = THREE.MathUtils.clamp(ppz, -14, 14);
    const dStream = Math.hypot(ppx - 13.8, ppz - streamZ);
    const dKerbauPond = Math.hypot(ppx - 8.8, ppz + 2.5);
    const dBebekPond = Math.hypot(ppx - 9.9, ppz + 9.7);
    audio.setWaterProximity(Math.min(dStream, dKerbauPond, dBebekPond));

    if (this.player.actionTimer > 0) {
      this.player.actionTimer -= dt;
      if (this.player.actionTimer <= 0) this.player.actionName = 'none';
    }
    updateCharacterAnimation(
      this.peternak,
      {
        speedRatio: Math.min(1, curSpeed / Math.max(0.1, activeSpeed)),
        running: this.player.running && curSpeed > 1.0,
        airborne: this.player.airborne,
        jumpY: this.player.jumpY,
        action: this.player.actionName,
        justLanded: this.player.justLanded
      },
      dt,
      this.elapsed
    );

    // 2. Smooth third-person camera follow + zoom
    const o = this.orbit;
    o.theta = damp(o.theta, o.goalTheta, 8.5, dt);
    o.radius = damp(o.radius, o.goalRadius, 7.5, dt);
    const dynamicPhi = o.charFocus
      ? o.goalPhi
      : o.goalRadius < 11.5
        ? Math.min(o.goalPhi, 0.86)
        : o.goalPhi;
    o.phi = damp(o.phi, dynamicPhi, 7.5, dt);

    const focusX = o.overviewMode ? 0.5 : this.peternak.position.x + (o.charFocus ? 0 : this.player.velX * 0.24);
    const focusZ = o.overviewMode ? 0.0 : this.peternak.position.z + (o.charFocus ? 0 : this.player.velZ * 0.24);
    const focusY = o.overviewMode ? 1.1 : o.charFocus ? 1.25 : 1.2 + this.player.jumpY * 0.25;
    o.target.x = damp(o.target.x, focusX, o.overviewMode ? 3.5 : 6.8, dt);
    o.target.y = damp(o.target.y, focusY, 6.5, dt);
    o.target.z = damp(o.target.z, focusZ, o.overviewMode ? 3.5 : 6.8, dt);
    this._updateCameraImmediate();

    // Gently move directional sunlight shadow box with Peternak
    this.sun.position.set(this.peternak.position.x + 16, 26, this.peternak.position.z + 14);
    this.sun.target.position.set(this.peternak.position.x, 0, this.peternak.position.z);

    if (this.cloudGroup) {
      this.cloudGroup.position.x = this.peternak.position.x * 0.65;
      this.cloudGroup.position.z = this.peternak.position.z * 0.65;
    }
    this.clouds.forEach((c) => {
      c.position.x += c.userData.speed * dt;
      if (c.position.x > 34) c.position.x = -34;
    });

    // Animated stream flow ripples
    this.streamRipples.forEach((r) => {
      r.position.z += r.userData.speed * dt;
      if (r.position.z > 13.5) r.position.z = -12.5;
    });

    // Wind-swaying & player-reactive instanced grass blades
    if (this.grassMesh && this.grassMesh.visible && this.grassData.length > 0) {
      const px = this.peternak.position.x;
      const pz = this.peternak.position.z;
      for (let i = 0; i < this.grassData.length; i++) {
        const g = this.grassData[i];
        const windX = Math.sin(this.elapsed * 2.0 + g.phase) * 0.14;
        const windZ = Math.cos(this.elapsed * 1.6 + g.phase) * 0.08;
        const dx = g.x - px;
        const dz = g.z - pz;
        const dSq = dx * dx + dz * dz;
        let pushX = 0;
        let pushZ = 0;
        if (dSq < 2.25 && dSq > 0.001) {
          const d = Math.sqrt(dSq);
          const f = (1 - d / 1.5) * 0.68;
          pushX = (dx / d) * f;
          pushZ = (dz / d) * f;
        }
        g.bendX = damp(g.bendX, windX + pushZ * 0.85, 8, dt);
        g.bendZ = damp(g.bendZ, windZ - pushX * 0.85, 8, dt);
        this.grassDummy.position.set(g.x, 0, g.z);
        this.grassDummy.scale.set(1, g.scale, 1);
        this.grassDummy.rotation.set(g.bendX, 0, g.bendZ);
        this.grassDummy.updateMatrix();
        this.grassMesh.setMatrixAt(i, this.grassDummy.matrix);
      }
      this.grassMesh.instanceMatrix.needsUpdate = true;
    }

    if (this.waterMesh) {
      this.waterMesh.position.y = 0.095 + Math.sin(this.elapsed * 2.1) * 0.015;
    }
    if (this.walkTargetRing.visible) {
      const s = 0.9 + Math.sin(this.elapsed * 7) * 0.14;
      this.walkTargetRing.scale.set(s, s, 1);
    }

    // 3. Lazy view-frustum + distance chunk streaming
    this.chunks.update(this.peternak.position, this.camera, dt);

    // Check zone change
    const zoneName = this.chunks.getZoneName(this.peternak.position.x, this.peternak.position.z);
    if (zoneName !== this.lastZoneName) {
      this.lastZoneName = zoneName;
      if (this.callbacks.onZoneChange) this.callbacks.onZoneChange(zoneName);
    }

    // 4. Smoothly update animals + find closest interactable for proximity bar
    const w = window.innerWidth;
    const h = window.innerHeight;
    const projVec = new THREE.Vector3();
    let closestAnimal = null;
    let closestAnimalDist = 3.8;
    const visibleBadges = [];

    this.animalsStateRef.forEach((a) => {
      const mesh = this.animalMeshes.get(a.id);
      if (!mesh) return;
      const u = mesh.userData;
      const zone = ZONES[a.species] || ZONES.sapi;

      const gi = growthInfo(a);
      a.growthT = gi.t;
      let wantAx = 0;
      let wantAz = 0;
      let faceTo = null;
      if (a.status === 'dead') {
        a.activity = 'dead';
      } else if (a.status === 'poisoned') {
        a.activity = 'idle';
      } else if (u.ai) {
        const res = this._animalAI(a, mesh, u, zone, dt);
        wantAx = res.ax;
        wantAz = res.az;
        faceTo = res.face || (u.ai.face && (a.activity === 'eat' || a.activity === 'drink') ? u.ai.face : null);
      }

      // Pemisahan lembut antar hewan agar tidak bertumpuk
      if (a.status !== 'dead') {
        this.animalMeshes.forEach((om, oid) => {
          if (oid === a.id) return;
          const ddx = mesh.position.x - om.position.x;
          const ddz = mesh.position.z - om.position.z;
          const dd = Math.hypot(ddx, ddz);
          const minSep = (u.hitRadius + om.userData.hitRadius) * 0.55;
          if (dd > 0.001 && dd < minSep) {
            const push = (minSep - dd) * 1.6;
            wantAx += (ddx / dd) * push;
            wantAz += (ddz / dd) * push;
          }
        });
      }

      u.velX = damp(u.velX || 0, wantAx, 5.0, dt);
      u.velZ = damp(u.velZ || 0, wantAz, 5.0, dt);
      mesh.position.x += u.velX * dt;
      mesh.position.z += u.velZ * dt;
      if (a.status !== 'dead') {
        mesh.position.x = THREE.MathUtils.clamp(mesh.position.x, zone.center.x - zone.rx - 0.3, zone.center.x + zone.rx + 0.3);
        mesh.position.z = THREE.MathUtils.clamp(mesh.position.z, zone.center.z - zone.rz - 0.3, zone.center.z + zone.rz + 0.3);
      }

      const aSpd = Math.hypot(u.velX, u.velZ);
      if (aSpd > 0.12) {
        mesh.rotation.y = dampAngle(mesh.rotation.y, Math.atan2(u.velX, u.velZ), 5.5, dt);
      } else if (faceTo) {
        mesh.rotation.y = dampAngle(mesh.rotation.y, Math.atan2(faceTo.x - mesh.position.x, faceTo.z - mesh.position.z), 4, dt);
      }

      // Suara otomatis (spasial): hewan sesekali bersuara, lebih sering saat lapar/haus
      if (u.ai && a.status !== 'dead' && a.activity !== 'sleep') {
        u.ai.voiceT -= dt;
        if (u.ai.voiceT <= 0) {
          const needy = a.hunger < 35 || a.hydration < 35 || a.status === 'sick';
          u.ai.voiceT = (needy ? 9 : 22) + Math.random() * (needy ? 12 : 30);
          this.animalVoice(a.id);
        }
      }

      updateAnimalAnimation(mesh, a, dt, this.elapsed);

      const pd = Math.hypot(mesh.position.x - this.peternak.position.x, mesh.position.z - this.peternak.position.z);
      if (pd < closestAnimalDist) {
        closestAnimalDist = pd;
        closestAnimal = { type: 'animal', id: a.id, data: a, distance: pd, pos: mesh.position, radius: u.hitRadius };
      }

      if (this.selectedId === a.id && this.selectionRing) {
        this.selectionRing.visible = true;
        this.selectionRing.position.set(mesh.position.x, 0.055, mesh.position.z);
        const s = u.hitRadius * (0.96 + Math.sin(this.elapsed * 4) * 0.05);
        this.selectionRing.scale.set(s, s, 1);
      }

      const badge = this.animalBadges.get(a.id);
      if (badge) {
        if (pd > 24 || this.orbit.overviewMode) {
          badge.style.display = 'none';
        } else {
          projVec.copy(mesh.position);
          projVec.y += u.badgeHeight;
          projVec.project(this.camera);
          if (projVec.z > 1) {
            badge.style.display = 'none';
          } else {
            const sx = (projVec.x * 0.5 + 0.5) * w;
            const sy = (-projVec.y * 0.5 + 0.5) * h;
            const topSafe = w <= 720 ? 116 : 74;
            if (sy < topSafe || sy > h - 20 || sx < 10 || sx > w - 10) {
              badge.style.display = 'none';
            } else {
              visibleBadges.push({ badge, animal: a, x: sx, y: sy });
            }
          }
        }
      }
    });

    // Anti-overlap pass for floating badges
    visibleBadges.sort((p, q) => p.y - q.y);
    for (let i = 0; i < visibleBadges.length; i++) {
      for (let j = i + 1; j < visibleBadges.length; j++) {
        const b1 = visibleBadges[i];
        const b2 = visibleBadges[j];
        if (Math.abs(b1.x - b2.x) < 68 && Math.abs(b1.y - b2.y) < 28) {
          b1.y -= 16;
          b2.y += 14;
        }
      }
    }
    visibleBadges.forEach(({ badge, animal: a, x, y }) => {
      badge.style.display = 'flex';
      badge.style.transform = `translate(-50%, -100%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      const isDead = a.status === 'dead';
      const isPoisoned = a.status === 'poisoned';
      const needsAttention = !isDead && (isPoisoned || a.health < 55 || a.hunger < 30 || a.hydration < 30);
      badge.className = `animal-badge${isPoisoned ? ' badge-poison' : ''}${isDead ? ' badge-dead' : ''}${this.selectedId === a.id ? ' badge-selected' : ''}`;
      const icon = isDead ? '✝' : isPoisoned ? '☠' : a.harvestReady ? '★' : needsAttention ? '!' : '';
      const hpColor = isDead ? '#6b7280' : isPoisoned ? '#e63946' : a.health > 60 ? '#2b9348' : a.health > 35 ? '#f4a261' : '#e63946';
      badge.innerHTML = `<span class="badge-name">${icon ? `<em>${icon}</em> ` : ''}${a.stage && a.stage !== 'adult' ? '🌱 ' : ''}${a.name}</span><span class="badge-bar"><i style="width:${Math.max(0, Math.round(a.health))}%;background:${hpColor}"></i></span>`;
    });

    // 5. Proximity detection (animal takes priority when closer than village station)
    let nearby = null;
    if (!this.orbit.overviewMode) {
      const station = this.chunks.getNearbyStation(this.peternak.position.x, this.peternak.position.z);
      if (closestAnimal && (!station || closestAnimalDist < station.distance)) {
        nearby = closestAnimal;
        this.proximityRing.visible = true;
        this.proximityRing.position.set(closestAnimal.pos.x, 0.05, closestAnimal.pos.z);
        const s = closestAnimal.radius * (1.02 + Math.sin(this.elapsed * 5) * 0.06);
        this.proximityRing.scale.set(s, s, 1);
      } else if (station) {
        nearby = { type: 'station', id: station.id, data: station, distance: station.distance };
        this.proximityRing.visible = true;
        this.proximityRing.position.set(station.x, 0.05, station.z);
        const s = 1.65 + Math.sin(this.elapsed * 4.5) * 0.1;
        this.proximityRing.scale.set(s, s, 1);
      } else {
        this.proximityRing.visible = false;
      }
    } else {
      this.proximityRing.visible = false;
    }

    const nearbyKey = nearby ? `${nearby.type}:${nearby.id}` : '';
    if (nearbyKey !== this.lastNearbyKey) {
      this.lastNearbyKey = nearbyKey;
      if (this.callbacks.onProximityChange) this.callbacks.onProximityChange(nearby);
    }

    // 6. Particles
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
