import * as THREE from 'three';
import {
  createAnimalModel,
  updateAnimalAnimation,
  getSpeciesMotion,
  damp,
  dampAngle
} from './AnimalModels.js';
import { growthInfo, CROP_MAP, SEASONS, REGIONS, NPCS, STORY_CHAPTERS } from '../data/content.js';
import { audio } from '../game/AudioManager.js';
import { ZONES, NEW_PENS, FARM_PLOTS, WORKSHOP_POS, inPenRect } from './layout.js';
import { getTerrainHeight, getTerrainSlope } from './terrain.js';
import {
  createModularCharacter,
  applyCharacterAppearance,
  updateCharacterAnimation,
  DEFAULT_CHARACTER
} from './CharacterModel.js';
import { WorldChunkManager, WORLD_STATIONS } from './WorldChunks.js';
import {
  buildLongRiverSystem,
  animateLongRiver,
  getWaterInfo,
  getBridgeAt,
  isNearWater
} from './river.js';
import {
  BUILDING_MAP,
  FURNITURE_MAP,
  createBuildingMesh,
  createFurnitureMesh,
  setGhostState
} from './BuildingModels.js';
import {
  HomeInteriorManager,
  HOME_BOUNDS,
  HOME_DOOR_POS
} from './HomeInterior.js';

export { ZONES };

export class FarmScene {
  constructor(canvas, badgeLayer, callbacks = {}) {
    this.canvas = canvas;
    this.badgeLayer = badgeLayer;
    this.callbacks = callbacks;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x9bd7f2);
    this.scene.fog = new THREE.Fog(0xd4edf8, 24, 52);

    this.camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.2, 130);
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

    // Free-roaming Peternak state with run/crouch/jump/expression/hill-climb support
    this.player = {
      velX: 0,
      velZ: 0,
      speed: 5.4,
      runSpeed: 8.6,
      crouchSpeed: 2.8,
      running: false,
      crouching: false,
      jumpY: 0,
      jumpVel: 0,
      airborne: false,
      justLanded: false,
      joyX: 0,
      joyY: 0,
      walkGoal: null, // THREE.Vector3 | null
      walkQueue: [],
      stepDist: 0,
      actionName: 'none',
      actionTimer: 0,
      exprOverride: null,
      exprTimer: 0,
      climbedNotified: false,
      inWater: false,
      waterDepth: 0,
      waterBody: null,
      swimming: false,
      breath: 100,
      drowning: false,
      drownTimer: 0,
      swimSfxTimer: 0,
      bubbleSfxTimer: 0,
      sitting: false,
      sleeping: false,
      sitTarget: null,
      keys: new Set()
    };

    this.settings = {
      quality: 'medium',
      targetFps: 60
    };
    this._frameInterval = 1000 / 60;
    this._lastFrameTime = 0;

    this.coreObstacles = [
      { x: -0.6, z: -7.8, r: 3.4 },                       // main barn
      { x: -8.4, z: -0.3, r: 1.8 },                       // chicken coop
      { x: 8.8, z: -2.5, r: 2.3 },                        // kerbau pond center
      { x: WORKSHOP_POS.x, z: WORKSHOP_POS.z, r: 1.8 }    // rumah olah workshop
    ];

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.groundPlane = null;
    this.groundMat = null;
    this.animalMeshes = new Map();
    this.animalBadges = new Map();
    this.npcMeshes = new Map();
    this.npcBadges = new Map();
    this.npcSchedules = {};
    this.storyMarkers = new Map();
    this.plotGroups = new Map();
    this.plotsStateRef = [];
    this.upgradeMeshes = new Map();
    this.workshopWheel = null;
    this.isCraftingActive = false;
    this.isCookingActive = false;
    this.unlockedRegions = new Set(REGIONS.filter((r) => r.defaultUnlocked).map((r) => r.id));
    this.lastLockedWarn = 0;
    this.envState = { dayProgress: 0.2, weather: 'cerah', season: 'semi' };
    this._sunOffsetX = 16;
    this._sunOffsetY = 26;
    this.weatherPoints = null;
    this.weatherData = [];
    this.starPoints = null;
    this.farmLanternMats = [];
    this.particles = [];
    this.tempProps = [];
    this.clouds = [];
    this.streamRipples = [];
    this.riverSys = null;
    this.grassData = [];
    this.grassMesh = null;
    this.grassDummy = new THREE.Object3D();
    this.waterMesh = null;
    this.selectionRing = null;
    this.proximityRing = null;
    this.walkTargetRing = null;
    this.selectedId = null;
    this.lastNearbyKey = '';
    this.lastZoneName = 'Lembah Hijau';
    this.lastRegionId = 'green_valley';
    this.lastChunkUpdate = 0;
    this._charConfig = { ...DEFAULT_CHARACTER };
    this._lastWaterKey = '';

    // Phase 7: Placed Buildings, Home Interior & Build Mode
    this.outdoorGroup = new THREE.Group();
    this.scene.add(this.outdoorGroup);
    this.placedBuildingMeshes = new Map();
    this.placedBuildingsRef = [];
    this.homeStyleRef = {};
    this.isIndoors = false;
    this.currentRoom = null;
    this.lastRoomId = '';
    this.savedOutdoorPos = new THREE.Vector3(0, 0, 2.2);
    this.build = {
      active: false,
      scope: 'outdoor', // outdoor | indoor
      mode: 'place',    // place | move
      typeId: null,
      selectedUid: null,
      ghost: null,
      x: 0,
      z: 0,
      rot: 0,
      valid: false,
      dragging: false
    };

    this.clock = new THREE.Clock();
    this.elapsed = 0;
    this.animalsStateRef = [];

    this._buildLighting();
    const preOutdoorCount = this.scene.children.length;
    this._buildCoreFarm();
    this._buildStreamAndBridge();
    this._buildInteractiveGrass();
    this._buildFarmPlots();
    this._buildWorkshop();
    this._buildPenUpgrades();
    this._buildWeatherAndStars();
    // Pindahkan seluruh objek eksterior ke outdoorGroup agar masuk/keluar rumah instan & ringan
    const toMove = this.scene.children.slice(preOutdoorCount);
    toMove.forEach((child) => {
      if (child !== this.outdoorGroup) {
        this.scene.remove(child);
        this.outdoorGroup.add(child);
      }
    });

    this._buildRings();
    this._buildPeternak();
    const preNpcCount = this.scene.children.length;
    this._buildNpcs();
    this._buildStoryMarkers();
    const npcMove = this.scene.children.slice(preNpcCount);
    npcMove.forEach((child) => {
      this.scene.remove(child);
      this.outdoorGroup.add(child);
    });

    this.chunks = new WorldChunkManager(this.outdoorGroup);
    this.homeInterior = new HomeInteriorManager(this.scene);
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
    this.hemi = hemi;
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
    this.fill = fill;
    this.scene.add(fill);
  }

  _buildCoreFarm() {
    // Vertex-displaced walkable 3D meadow with smooth climbable hills & soft height shading
    const groundGeo = new THREE.PlaneGeometry(168, 168, 72, 72);
    groundGeo.rotateX(-Math.PI / 2);
    const pos = groundGeo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const valleyCol = new THREE.Color(0x6ea84b);
    const hillCol = new THREE.Color(0x88bf5d);
    const snowCol = new THREE.Color(0xeaf2f8);
    const tmpCol = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const vy = getTerrainHeight(vx, vz);
      pos.setY(i, vy);
      tmpCol.copy(valleyCol).lerp(hillCol, Math.min(1, vy / 3.0));
      if (Math.hypot(vx + 36, vz + 34) < 16 && vy > 0.4) {
        tmpCol.lerp(snowCol, Math.min(0.88, vy / 2.2));
      }
      colors[i * 3] = tmpCol.r;
      colors[i * 3 + 1] = tmpCol.g;
      colors[i * 3 + 2] = tmpCol.b;
    }
    groundGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    groundGeo.computeVertexNormals();
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.96,
      metalness: 0.0
    });
    this.groundMat = groundMat;
    const ground = new THREE.Mesh(groundGeo, groundMat);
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
    this._buildHayBale(3.4, -4.8, 0.5);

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
    this.riverSys = buildLongRiverSystem(this.scene);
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

  _buildFarmPlots() {
    // Raised dirt terrace border uniting all 6 farm plots
    const terrace = new THREE.Mesh(
      new THREE.BoxGeometry(5.0, 0.04, 6.0),
      new THREE.MeshStandardMaterial({ color: 0x8d6e4c, roughness: 0.96 })
    );
    terrace.position.set(-13.4, 0.02, 3.2);
    terrace.receiveShadow = true;
    this.scene.add(terrace);

    const frameMat = new THREE.MeshStandardMaterial({ color: 0x6f4a28, roughness: 0.9 });
    const readyRingGeo = new THREE.RingGeometry(0.72, 0.88, 22);
    readyRingGeo.rotateX(-Math.PI / 2);

    FARM_PLOTS.forEach((fp) => {
      const g = new THREE.Group();
      g.position.set(fp.x, 0.04, fp.z);

      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.14, 1.46), frameMat);
      frame.position.y = 0.07;
      frame.castShadow = true;
      frame.receiveShadow = true;
      g.add(frame);

      const soilMat = new THREE.MeshStandardMaterial({ color: 0x9b7a52, roughness: 0.98 });
      const soil = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.15, 1.26), soilMat);
      soil.position.y = 0.085;
      soil.receiveShadow = true;
      g.add(soil);

      // Tilled soil ridges (visible once tilled/planted/ready)
      const furrows = new THREE.Group();
      const furrowMat = new THREE.MeshStandardMaterial({ color: 0x5c3c20, roughness: 0.98 });
      for (let i = -1; i <= 1; i++) {
        const ridge = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.06, 0.16), furrowMat);
        ridge.position.set(0, 0.175, i * 0.32);
        ridge.receiveShadow = true;
        furrows.add(ridge);
      }
      furrows.visible = false;
      g.add(furrows);

      // Weed tufts
      const weeds = new THREE.Group();
      const weedMat = new THREE.MeshStandardMaterial({ color: 0x456b2e, roughness: 0.92 });
      [[-0.36, -0.34], [0.4, 0.28], [-0.24, 0.36]].forEach(([wx, wz]) => {
        const tuff = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.32, 5), weedMat);
        tuff.position.set(wx, 0.28, wz);
        tuff.rotation.z = (wx > 0 ? -0.25 : 0.22);
        weeds.add(tuff);
      });
      weeds.visible = false;
      g.add(weeds);

      // Dynamic crop container
      const cropGroup = new THREE.Group();
      cropGroup.position.y = 0.16;
      g.add(cropGroup);

      // Ready harvest golden ring
      const readyRing = new THREE.Mesh(
        readyRingGeo,
        new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
      );
      readyRing.position.y = 0.025;
      readyRing.visible = false;
      g.add(readyRing);

      this.scene.add(g);
      this.plotGroups.set(fp.id, {
        group: g,
        soilMat,
        furrowMat,
        furrows,
        weeds,
        cropGroup,
        readyRing,
        cropKey: ''
      });
    });
  }

  _populateCropMesh(cropGroup, cropId) {
    while (cropGroup.children.length > 0) {
      cropGroup.remove(cropGroup.children[0]);
    }
    if (!cropId) return;
    const spots = [[-0.32, -0.32], [0.32, -0.32], [0, 0], [-0.32, 0.32], [0.32, 0.32]];
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x4b943a, roughness: 0.88 });
    if (cropId === 'gandum') {
      const headMat = new THREE.MeshStandardMaterial({ color: 0xe6bc47, roughness: 0.72 });
      spots.forEach(([x, z]) => {
        const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 0.78, 5), stemMat);
        stalk.position.set(x, 0.39, z);
        const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.22, 4, 6), headMat);
        head.position.set(x, 0.78, z);
        cropGroup.add(stalk, head);
      });
    } else if (cropId === 'jagung') {
      const cobMat = new THREE.MeshStandardMaterial({ color: 0xf4c44e, roughness: 0.72 });
      spots.forEach(([x, z]) => {
        const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 1.02, 6), stemMat);
        stalk.position.set(x, 0.51, z);
        const cob = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.22, 4, 6), cobMat);
        cob.position.set(x + 0.08, 0.65, z);
        cob.rotation.z = -0.38;
        cropGroup.add(stalk, cob);
      });
    } else if (cropId === 'buah') {
      const bushMat = new THREE.MeshStandardMaterial({ color: 0x2d7a46, roughness: 0.85 });
      const berryMat = new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.45 });
      spots.forEach(([x, z]) => {
        const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), bushMat);
        bush.position.set(x, 0.22, z);
        const berry = new THREE.Mesh(new THREE.SphereGeometry(0.065, 6, 6), berryMat);
        berry.position.set(x + 0.14, 0.32, z + 0.1);
        cropGroup.add(bush, berry);
      });
    } else if (cropId === 'wortel') {
      const topMat = new THREE.MeshStandardMaterial({ color: 0x3ea34b, roughness: 0.85 });
      const rootMat = new THREE.MeshStandardMaterial({ color: 0xf48436, roughness: 0.75 });
      spots.forEach(([x, z]) => {
        const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.04, 0.12, 7), rootMat);
        tip.position.set(x, 0.06, z);
        const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.42, 5), topMat);
        tuft.position.set(x, 0.29, z);
        cropGroup.add(tip, tuft);
      });
    } else {
      // Rumput hijauan / default
      const gMat = new THREE.MeshStandardMaterial({ color: 0x3a9b47, roughness: 0.86 });
      spots.forEach(([x, z]) => {
        const blade = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.68, 5), gMat);
        blade.position.set(x, 0.34, z);
        cropGroup.add(blade);
      });
    }
  }

  syncPlots(plots = []) {
    this.plotsStateRef = plots;
    plots.forEach((p) => {
      const entry = this.plotGroups.get(p.id);
      if (!entry) return;
      const isTilled = p.state !== 'untilled';
      entry.furrows.visible = isTilled;
      if (!isTilled) {
        entry.soilMat.color.setHex(0x9b7a52);
      } else if (p.watered) {
        entry.soilMat.color.setHex(0x4b2f16);
        entry.furrowMat.color.setHex(0x3a2310);
      } else {
        entry.soilMat.color.setHex(0x7d5432);
        entry.furrowMat.color.setHex(0x5c3c20);
      }
      entry.weeds.visible = !!p.hasWeeds;
      entry.readyRing.visible = p.state === 'ready';

      if ((p.state === 'planted' || p.state === 'ready') && p.cropId) {
        if (entry.cropKey !== p.cropId) {
          this._populateCropMesh(entry.cropGroup, p.cropId);
          entry.cropKey = p.cropId;
        }
        entry.cropGroup.visible = true;
        const sc = 0.28 + Math.min(1, p.growth || 0) * 0.78;
        entry.cropGroup.scale.set(0.65 + sc * 0.35, sc, 0.65 + sc * 0.35);
      } else {
        entry.cropGroup.visible = false;
        entry.cropKey = '';
      }
    });
  }

  _buildWorkshop() {
    const g = new THREE.Group();
    g.position.set(WORKSHOP_POS.x, 0, WORKSHOP_POS.z);

    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.26, 2.8),
      new THREE.MeshStandardMaterial({ color: 0xa68966, roughness: 0.94 })
    );
    floor.position.y = 0.13;
    floor.receiveShadow = true;
    g.add(floor);

    const postMat = new THREE.MeshStandardMaterial({ color: 0x6f451f, roughness: 0.9 });
    [[-1.35, -1.15], [1.35, -1.15], [-1.35, 1.15], [1.35, 1.15]].forEach(([px, pz]) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.4, 0.18), postMat);
      post.position.set(px, 1.28, pz);
      post.castShadow = true;
      g.add(post);
    });

    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(2.9, 2.1, 0.18),
      new THREE.MeshStandardMaterial({ color: 0xefe3c8, roughness: 0.85 })
    );
    backWall.position.set(0, 1.2, -1.15);
    backWall.castShadow = true;
    g.add(backWall);

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(2.6, 1.25, 4),
      new THREE.MeshStandardMaterial({ color: 0xb55331, roughness: 0.78 })
    );
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.14, 1.0, 1.0);
    roof.position.y = 2.95;
    roof.castShadow = true;
    g.add(roof);

    // Workbench & cheese aging barrel
    const bench = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 0.78, 0.7),
      new THREE.MeshStandardMaterial({ color: 0x8d5f34, roughness: 0.88 })
    );
    bench.position.set(-0.35, 0.65, -0.45);
    bench.castShadow = true;
    g.add(bench);

    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.36, 0.78, 10),
      new THREE.MeshStandardMaterial({ color: 0x7c4e24, roughness: 0.86 })
    );
    barrel.position.set(0.88, 0.65, -0.3);
    barrel.castShadow = true;
    g.add(barrel);

    const cheese = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.18, 10),
      new THREE.MeshStandardMaterial({ color: 0xf4c44e, roughness: 0.65 })
    );
    cheese.position.set(-0.4, 1.13, -0.45);
    g.add(cheese);

    // Spinning side paddle wheel (spins while craftingQueue has active job)
    const wheel = new THREE.Group();
    wheel.position.set(1.62, 1.35, 0.1);
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.62, 0.06, 6, 12),
      new THREE.MeshStandardMaterial({ color: 0x6f451f, roughness: 0.88 })
    );
    rim.rotation.y = Math.PI / 2;
    wheel.add(rim);
    for (let i = 0; i < 4; i++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.24, 0.1), postMat);
      spoke.rotation.x = (i * Math.PI) / 4;
      wheel.add(spoke);
    }
    this.workshopWheel = wheel;
    g.add(wheel);

    // Warm workshop lantern (brightens at night)
    const lanternMat = new THREE.MeshStandardMaterial({
      color: 0xffd166,
      roughness: 0.3,
      emissive: 0xf4a261,
      emissiveIntensity: 0.6
    });
    this.farmLanternMats.push(lanternMat);
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), lanternMat);
    lantern.position.set(-1.1, 2.25, 1.15);
    g.add(lantern);

    this.scene.add(g);
  }

  setCraftingActive(flag) {
    this.isCraftingActive = !!flag;
  }

  _buildPenUpgrades() {
    const configs = [
      { id: 'kandang_unggas', x: -6.2, z: 2.2, w: 6.4, d: 2.0 },
      { id: 'kandang_besar', x: 1.5, z: 3.0, w: 7.4, d: 2.2 },
      { id: 'kandang_kecil', x: -2.5, z: 11.8, w: 9.8, d: 2.0 },
      { id: 'dapur_olahan', x: WORKSHOP_POS.x, z: WORKSHOP_POS.z, w: 3.4, d: 2.8, isWorkshop: true }
    ];

    configs.forEach((cfg) => {
      const lv2 = new THREE.Group();
      const lv3 = new THREE.Group();

      if (!cfg.isWorkshop) {
        const postMat = new THREE.MeshStandardMaterial({ color: 0x6f4a28, roughness: 0.9 });
        const roofMat = new THREE.MeshStandardMaterial({ color: 0x2f6f4e, roughness: 0.78 });
        const shRoof = new THREE.Mesh(new THREE.BoxGeometry(cfg.w * 0.65, 0.14, cfg.d), roofMat);
        shRoof.position.set(cfg.x, 2.35, cfg.z + 1.2);
        shRoof.rotation.x = 0.16;
        shRoof.castShadow = true;
        lv2.add(shRoof);
        [-cfg.w * 0.28, cfg.w * 0.28].forEach((ox) => {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.35, 6), postMat);
          post.position.set(cfg.x + ox, 1.18, cfg.z + 1.2);
          post.castShadow = true;
          lv2.add(post);
        });

        // Lv3 glowing trim & lanterns
        const trim = new THREE.Mesh(
          new THREE.BoxGeometry(cfg.w * 0.68, 0.12, 0.12),
          new THREE.MeshStandardMaterial({ color: 0xe6b84c, roughness: 0.45, metalness: 0.25 })
        );
        trim.position.set(cfg.x, 2.38, cfg.z + 0.24);
        lv3.add(trim);
        const lMat = new THREE.MeshStandardMaterial({
          color: 0xffe082,
          roughness: 0.3,
          emissive: 0xffa726,
          emissiveIntensity: 0.9
        });
        this.farmLanternMats.push(lMat);
        [-cfg.w * 0.28, cfg.w * 0.28].forEach((ox) => {
          const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), lMat);
          lamp.position.set(cfg.x + ox, 2.08, cfg.z + 0.4);
          lv3.add(lamp);
        });
      } else {
        // Workshop upgrade canopy & golden banner lantern
        const awning = new THREE.Mesh(
          new THREE.BoxGeometry(3.2, 0.12, 1.1),
          new THREE.MeshStandardMaterial({ color: 0x2f6f4e, roughness: 0.78 })
        );
        awning.position.set(cfg.x, 2.3, cfg.z + 1.55);
        awning.rotation.x = 0.28;
        lv2.add(awning);
        const lMat = new THREE.MeshStandardMaterial({
          color: 0xffdf7e,
          roughness: 0.3,
          emissive: 0xffa726,
          emissiveIntensity: 1.0
        });
        this.farmLanternMats.push(lMat);
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), lMat);
        lamp.position.set(cfg.x + 1.1, 2.25, cfg.z + 1.35);
        lv3.add(lamp);
      }

      lv2.visible = false;
      lv3.visible = false;
      this.scene.add(lv2, lv3);
      this.upgradeMeshes.set(cfg.id, { lv2, lv3 });
    });
  }

  syncUpgrades(upgrades = {}) {
    this.upgradeMeshes.forEach((m, id) => {
      const lv = upgrades[id] || 1;
      m.lv2.visible = lv >= 2;
      m.lv3.visible = lv >= 3;
    });
  }

  _buildWeatherAndStars() {
    // Pooled weather particles following Peternak (rain / snow / wind leaves)
    const maxCount = 180;
    const positions = new Float32Array(maxCount * 3);
    this.weatherData = [];
    for (let i = 0; i < maxCount; i++) {
      const x = (Math.random() - 0.5) * 32;
      const y = Math.random() * 14;
      const z = (Math.random() - 0.5) * 32;
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      this.weatherData.push({ x, y, z, spd: 0.75 + Math.random() * 0.55 });
    }
    const wGeo = new THREE.BufferGeometry();
    wGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const wMat = new THREE.PointsMaterial({
      color: 0xbde0fe,
      size: 0.22,
      transparent: true,
      opacity: 0.78,
      depthWrite: false
    });
    this.weatherPoints = new THREE.Points(wGeo, wMat);
    this.weatherPoints.visible = false;
    this.scene.add(this.weatherPoints);

    // Night starfield dome
    const starCount = 140;
    const sPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const th = Math.random() * Math.PI * 2;
      const ph = 0.2 + Math.random() * 0.95;
      const r = 74;
      sPos[i * 3] = Math.sin(ph) * Math.cos(th) * r;
      sPos[i * 3 + 1] = Math.cos(ph) * r + 6;
      sPos[i * 3 + 2] = Math.sin(ph) * Math.sin(th) * r;
    }
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    this.starPoints = new THREE.Points(
      sGeo,
      new THREE.PointsMaterial({ color: 0xfff8d6, size: 0.85, transparent: true, opacity: 0, depthWrite: false })
    );
    this.scene.add(this.starPoints);
  }

  syncEnvironment({ dayProgress = 0.2, weather = 'cerah', season = 'semi', quality = null } = {}) {
    this.envState = { dayProgress, weather, season };
    const q = quality || this.settings.quality || 'medium';
    const hour = (6 + dayProgress * 24) % 24;

    // Day/night factor: 0 = bright day, 1 = deep night
    let nightFactor = 0;
    let duskFactor = 0;
    if (hour >= 19 || hour < 5) nightFactor = 1;
    else if (hour >= 17 && hour < 19) {
      duskFactor = 1 - Math.abs(hour - 18);
      nightFactor = (hour - 17) / 2;
    } else if (hour >= 5 && hour < 7) {
      duskFactor = 1 - Math.abs(hour - 6);
      nightFactor = 1 - (hour - 5) / 2;
    }

    const sObj = SEASONS.find((s) => s.key === season) || SEASONS[0];
    const sky = new THREE.Color(sObj.skyTint);
    if (duskFactor > 0) sky.lerp(new THREE.Color(0xf4a261), duskFactor * 0.45);
    if (nightFactor > 0) sky.lerp(new THREE.Color(0x162447), nightFactor * 0.86);

    if (weather === 'berawan') sky.lerp(new THREE.Color(0x9fb1bd), 0.35);
    else if (weather === 'hujan') sky.lerp(new THREE.Color(0x6d8091), 0.48);
    else if (weather === 'hujan_deras') sky.lerp(new THREE.Color(0x415163), 0.65);
    else if (weather === 'berkabut') sky.lerp(new THREE.Color(0xcfd8dc), 0.58);
    else if (weather === 'bersalju') sky.lerp(new THREE.Color(0xd9e6f0), 0.42);

    this.scene.background.copy(sky);

    // Fog range respects graphics quality & weather
    let fogNear = q === 'low' ? 18 : q === 'high' ? 28 : 24;
    let fogFar = q === 'low' ? 38 : q === 'high' ? 68 : 56;
    if (weather === 'berkabut') { fogNear = 8; fogFar = 28; }
    else if (weather === 'hujan_deras') { fogNear = 12; fogFar = 36; }
    else if (weather === 'hujan') { fogNear = 16; fogFar = 42; }
    const fogCol = sky.clone().lerp(new THREE.Color(0xffffff), nightFactor > 0.5 ? 0.06 : 0.25);
    if (!this.scene.fog) {
      this.scene.fog = new THREE.Fog(fogCol, fogNear, fogFar);
    } else {
      this.scene.fog.color.copy(fogCol);
      this.scene.fog.near = fogNear;
      this.scene.fog.far = fogFar;
    }

    // Lighting intensities & sun arc
    const sunAngle = ((hour - 6) / 12) * Math.PI;
    this._sunOffsetX = Math.cos(sunAngle) * 20;
    this._sunOffsetY = Math.max(7, Math.sin(sunAngle) * 26);
    if (this.hemi) {
      this.hemi.intensity = 1.0 - nightFactor * 0.58;
      this.hemi.color.setHex(nightFactor > 0.6 ? 0x6b87b8 : 0xe5f5ff);
    }
    if (this.sun) {
      const wDim = weather === 'hujan_deras' ? 0.52 : weather === 'hujan' || weather === 'berawan' ? 0.72 : 1.0;
      this.sun.intensity = Math.max(0.28, (1.8 - nightFactor * 1.45) * wDim);
      this.sun.color.setHex(duskFactor > 0.25 ? 0xffcb8c : nightFactor > 0.6 ? 0x8ea9db : 0xfff4d6);
    }
    if (this.fill) {
      this.fill.intensity = Math.max(0.18, 0.35 - nightFactor * 0.15);
    }

    // Ground season tint
    if (this.groundMat) {
      this.groundMat.color.lerp(new THREE.Color(sObj.groundTint), 0.15);
    }

    // Stars & glowing night lanterns
    if (this.starPoints) {
      this.starPoints.material.opacity = Math.max(0, (nightFactor - 0.35) * 1.35);
      this.starPoints.visible = nightFactor > 0.35;
    }
    this.farmLanternMats.forEach((m) => {
      m.emissiveIntensity = 0.45 + nightFactor * 1.45;
    });
    if (this.chunks) {
      this.chunks.setNightFactor(nightFactor);
      this.chunks.setWindStrength(weather === 'berangin' || weather === 'hujan_deras' ? 2.2 : weather === 'hujan' ? 1.4 : 1.0);
      this.chunks.setSeasonTheme(season);
    }

    // Weather particles visibility & style
    if (this.weatherPoints) {
      const active = weather === 'hujan' || weather === 'hujan_deras' || weather === 'bersalju' || weather === 'berangin';
      this.weatherPoints.visible = active;
      if (active) {
        const cap = q === 'low' ? 45 : q === 'high' ? 180 : 110;
        this.weatherPoints.geometry.setDrawRange(0, cap);
        if (weather === 'bersalju') {
          this.weatherPoints.material.color.setHex(0xffffff);
          this.weatherPoints.material.size = 0.28;
          this.weatherPoints.material.opacity = 0.88;
        } else if (weather === 'berangin') {
          this.weatherPoints.material.color.setHex(0xe9c46a);
          this.weatherPoints.material.size = 0.22;
          this.weatherPoints.material.opacity = 0.7;
        } else {
          this.weatherPoints.material.color.setHex(weather === 'hujan_deras' ? 0x90e0ef : 0xcdeaff);
          this.weatherPoints.material.size = weather === 'hujan_deras' ? 0.24 : 0.18;
          this.weatherPoints.material.opacity = weather === 'hujan_deras' ? 0.85 : 0.65;
        }
      }
    }
  }

  setUnlockedRegions(list = []) {
    this.unlockedRegions = new Set(list);
    this.storyMarkers.forEach((entry) => {
      entry.group.visible = this.unlockedRegions.has(entry.data.regionId);
    });
  }

  _buildStoryMarkers() {
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x8f8a7e, roughness: 0.88, metalness: 0.04 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x7a5130, roughness: 0.82, metalness: 0.05 });
    const scrollMat = new THREE.MeshStandardMaterial({ color: 0xf7edd2, roughness: 0.75 });
    const baseGeo = new THREE.CylinderGeometry(0.42, 0.5, 0.24, 6);
    const postGeo = new THREE.BoxGeometry(0.24, 0.82, 0.24);
    const topGeo = new THREE.BoxGeometry(0.68, 0.1, 0.52);
    const scrollGeo = new THREE.BoxGeometry(0.48, 0.06, 0.34);
    const orbGeo = new THREE.OctahedronGeometry(0.22, 0);

    STORY_CHAPTERS.forEach((ch, idx) => {
      const g = new THREE.Group();
      const gy = getTerrainHeight(ch.x, ch.z);
      g.position.set(ch.x, gy, ch.z);

      const base = new THREE.Mesh(baseGeo, stoneMat);
      base.position.y = 0.12;
      base.castShadow = true;
      base.receiveShadow = true;
      g.add(base);

      const post = new THREE.Mesh(postGeo, woodMat);
      post.position.y = 0.58;
      post.castShadow = true;
      g.add(post);

      const lectern = new THREE.Mesh(topGeo, woodMat);
      lectern.position.y = 1.02;
      lectern.rotation.x = 0.35;
      lectern.castShadow = true;
      g.add(lectern);

      const scroll = new THREE.Mesh(scrollGeo, scrollMat);
      scroll.position.set(0, 1.08, 0.02);
      scroll.rotation.x = 0.35;
      g.add(scroll);

      const orbMat = new THREE.MeshStandardMaterial({
        color: 0xffd166,
        emissive: 0xf5b700,
        emissiveIntensity: 0.85,
        roughness: 0.25,
        metalness: 0.2
      });
      const orb = new THREE.Mesh(orbGeo, orbMat);
      orb.position.y = 1.48;
      orb.castShadow = false;
      g.add(orb);

      g.traverse((child) => {
        child.userData.storyId = ch.id;
      });
      g.visible = this.unlockedRegions.has(ch.regionId);
      this.scene.add(g);
      this.storyMarkers.set(ch.id, { group: g, orb, orbMat, data: ch, phase: idx * 0.9 });
    });
  }

  syncStories(discoveredIds = []) {
    const found = new Set(discoveredIds || []);
    this.storyMarkers.forEach((entry, id) => {
      const done = found.has(id);
      if (done) {
        entry.orbMat.color.setHex(0x74c69d);
        entry.orbMat.emissive.setHex(0x40916c);
        entry.orbMat.emissiveIntensity = 0.45;
      } else {
        entry.orbMat.color.setHex(0xffd166);
        entry.orbMat.emissive.setHex(0xf5b700);
        entry.orbMat.emissiveIntensity = 0.85;
      }
    });
  }

  teleportTo(x, z) {
    const gy = getTerrainHeight(x, z);
    this.peternak.position.set(x, gy, z);
    this.player.velX = 0;
    this.player.velZ = 0;
    this.player.walkGoal = null;
    this.player.walkQueue = [];
    this.walkTargetRing.visible = false;
    this.orbit.target.set(x, gy + 1.2, z);
    this.chunks.update(this.peternak.position, this.camera, 0.016);
    this._updateCameraImmediate();
  }

  triggerPlotAction(plotId, type = 'till') {
    const entry = this.plotGroups.get(plotId);
    const animMap = { till: 'harvest', harvest: 'harvest', plant: 'feed', water: 'feed', tend: 'feed' };
    this.playCharacterAction(animMap[type] || 'feed', 0.95);
    if (entry) {
      this.peternak.rotation.y = Math.atan2(
        entry.group.position.x - this.peternak.position.x,
        entry.group.position.z - this.peternak.position.z
      );
      const pType = type === 'water' ? 'water' : type === 'harvest' ? 'levelup' : 'feed';
      this.spawnParticles(pType, entry.group.position.clone().add(new THREE.Vector3(0, 0.45, 0)));
    }
  }

  _buildPeternak() {
    this.peternak = createModularCharacter(this._charConfig);
    this.peternak.position.set(-0.6, getTerrainHeight(-0.6, -1.2), -1.2);
    this.scene.add(this.peternak);
  }

  _buildNpcs() {
    NPCS.forEach((npc) => {
      const slot = npc.fallbackSlot || npc.schedule?.pagi || { x: 0, z: 0, activity: 'idle' };
      const mesh = createModularCharacter(npc.appearance);
      mesh.scale.setScalar(npc.scale || 1);
      mesh.position.set(slot.x, getTerrainHeight(slot.x, slot.z), slot.z);
      mesh.userData.npcId = npc.id;
      mesh.userData.npcMeta = npc;
      mesh.userData.npcTarget = new THREE.Vector3(slot.x, 0, slot.z);
      mesh.userData.npcActivity = slot.activity || 'idle';
      mesh.userData.npcSpeed = 2.3;
      mesh.userData.npcExpr = null;
      mesh.userData.npcExprTimer = 0;
      mesh.userData.npcAction = null;
      mesh.userData.npcActionTimer = 0;
      mesh.traverse((child) => {
        child.userData.npcId = npc.id;
      });
      this.scene.add(mesh);
      this.npcMeshes.set(npc.id, mesh);

      const badge = document.createElement('button');
      badge.type = 'button';
      badge.className = 'npc-badge';
      badge.setAttribute('data-npc-id', npc.id);
      badge.textContent = `${npc.icon} ${npc.name}`;
      badge.addEventListener('click', (e) => {
        e.stopPropagation();
        this.guideToNpc(npc.id);
        this.callbacks.onSelectNpc?.(npc.id);
      });
      this.badgeLayer.appendChild(badge);
      this.npcBadges.set(npc.id, badge);
    });
  }

  syncNpcSchedules(scheduleMap = {}) {
    this.npcSchedules = scheduleMap;
    this.npcMeshes.forEach((mesh, id) => {
      const slot = scheduleMap[id];
      if (!slot) return;
      const u = mesh.userData;
      u.npcTarget.set(slot.x, 0, slot.z);
      u.npcActivity = slot.activity || 'idle';
      if (Math.hypot(slot.x - mesh.position.x, slot.z - mesh.position.z) > 18) {
        mesh.position.set(slot.x, getTerrainHeight(slot.x, slot.z), slot.z);
      }
    });
  }

  triggerNpcReaction(npcId, npcExpr = 'senang', playerExpr = 'senang') {
    const mesh = this.npcMeshes.get(npcId);
    if (mesh) {
      const u = mesh.userData;
      u.npcExpr = npcExpr;
      u.npcExprTimer = 3.2;
      u.npcAction = 'greeting';
      u.npcActionTimer = 1.8;
      this.spawnParticles('heart', mesh.position.clone().add(new THREE.Vector3(0, 1.9, 0)));
      const d = Math.hypot(mesh.position.x - this.peternak.position.x, mesh.position.z - this.peternak.position.z);
      if (d > 0.2 && d < 6 && !this.orbit.charFocus) {
        this.peternak.rotation.y = Math.atan2(mesh.position.x - this.peternak.position.x, mesh.position.z - this.peternak.position.z);
      }
    }
    this.setExpressionOverride(playerExpr, 2.8);
    this.playCharacterAction('greeting', 1.1);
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
      this.orbit.goalRadius = 4.3;
      this.orbit.goalPhi = 1.28;
      this.orbit.goalTheta = this.peternak.rotation.y + 0.15;
    } else {
      this.orbit.goalRadius = this.orbit.savedRadius || 15.5;
      this.orbit.goalPhi = this.orbit.savedPhi || 0.92;
    }
  }

  rotateCharacterPreview(delta = 0.75) {
    if (this.peternak) {
      this.peternak.rotation.y += delta;
    }
  }

  setRunning(flag) {
    this.player.running = !!flag;
    if (this.player.running && this.player.crouching) {
      this.player.crouching = false;
      this.callbacks.onCrouchChange?.(false);
    }
  }

  setCrouching(flag) {
    this.player.crouching = !!flag;
    if (this.player.crouching) this.player.running = false;
    this.callbacks.onCrouchChange?.(this.player.crouching);
  }

  setExpressionOverride(expr, duration = 2.5) {
    this.player.exprOverride = expr || null;
    this.player.exprTimer = expr ? duration : 0;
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
      if (this.grassMesh) this.grassMesh.visible = false;
      this.chunks.setSightDistance(30);
    } else if (quality === 'high') {
      this.renderer.setPixelRatio(Math.min(dpr, 2));
      this.renderer.shadowMap.enabled = true;
      if (this.grassMesh) this.grassMesh.visible = true;
      this.chunks.setSightDistance(56);
    } else {
      this.renderer.setPixelRatio(Math.min(dpr, 1.5));
      this.renderer.shadowMap.enabled = true;
      if (this.grassMesh) this.grassMesh.visible = true;
      this.chunks.setSightDistance(44);
    }
    this.sun.castShadow = this.renderer.shadowMap.enabled;
    this.syncEnvironment({ ...this.envState, quality });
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
      this.player.walkQueue = [];
      this.walkTargetRing.visible = false;
    }
  }

  guidePeternakTo(x, z) {
    const dest = new THREE.Vector3(
      THREE.MathUtils.clamp(x, -65, 65),
      0,
      THREE.MathUtils.clamp(z, -65, 65)
    );
    this.player.walkQueue = [];
    const dist = Math.hypot(dest.x - this.peternak.position.x, dest.z - this.peternak.position.z);
    const crossDist = Math.hypot(-this.peternak.position.x, -0.8 - this.peternak.position.z);
    if (dist > 18 && crossDist > 4) {
      this.player.walkGoal = new THREE.Vector3(0, 0, -0.8);
      this.player.walkQueue.push(dest);
    } else {
      this.player.walkGoal = dest;
    }
    this.walkTargetRing.position.set(dest.x, getTerrainHeight(dest.x, dest.z) + 0.048, dest.z);
    this.walkTargetRing.visible = true;
  }

  guideToAnimal(animalId) {
    const mesh = this.animalMeshes.get(animalId);
    if (!mesh) return;
    this.selectedId = animalId;
    this.guidePeternakTo(mesh.position.x, mesh.position.z + 1.85);
  }

  guideToNpc(npcId) {
    const mesh = this.npcMeshes.get(npcId);
    if (!mesh) return;
    const dx = this.peternak.position.x - mesh.position.x;
    const dz = this.peternak.position.z - mesh.position.z;
    const d = Math.hypot(dx, dz);
    const tx = d > 0.25 ? mesh.position.x + (dx / d) * 1.85 : mesh.position.x;
    const tz = d > 0.25 ? mesh.position.z + (dz / d) * 1.85 : mesh.position.z + 1.85;
    this.guidePeternakTo(tx, tz);
  }

  guideToStation(stationId) {
    const st = WORLD_STATIONS.find((s) => s.id === stationId);
    if (!st) return;
    this.guidePeternakTo(st.x, st.z);
  }

  guideToStory(storyId) {
    const entry = this.storyMarkers.get(storyId);
    if (!entry) return;
    this.guidePeternakTo(entry.data.x, entry.data.z + 1.4);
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
        this.outdoorGroup.remove(mesh);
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
        this.outdoorGroup.add(mesh);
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
      if (e.code === 'KeyC' && !e.repeat) {
        this.setCrouching(!this.player.crouching);
      }
    });
    window.addEventListener('keyup', (e) => {
      this.player.keys.delete(e.code);
    });

    const onDown = (x, y) => {
      if (this.build.active) {
        this.build.dragging = true;
        this.orbit.isDragging = true;
        this.orbit.moved = false;
        this.orbit.lastX = x;
        this.orbit.lastY = y;
        return;
      }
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
      if (this.build.active && this.build.dragging && this.build.ghost) {
        // Seret hantu bangunan/furnitur jika jari menekan area lantai/tanah dekat objek
        this._dragBuildGhostToScreen(x, y);
        this.orbit.lastX = x;
        this.orbit.lastY = y;
        return;
      }
      this.orbit.goalTheta -= dx * 0.0058;
      this.orbit.goalPhi = THREE.MathUtils.clamp(this.orbit.goalPhi - dy * 0.0048, 0.42, 1.3);
      this.orbit.lastX = x;
      this.orbit.lastY = y;
    };
    const onUp = (x, y) => {
      const wasClick = this.orbit.isDragging && !this.orbit.moved;
      this.orbit.isDragging = false;
      this.build.dragging = false;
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
        this.build.dragging = false;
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
    if (this.orbit.overviewMode && !this.build.active) return;
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);

    // Build Mode tap: pilih objek terpasang atau pindah posisi preview
    if (this.build.active) {
      if (this.build.scope === 'indoor') {
        const fHits = this.raycaster.intersectObjects(this.homeInterior.getFurnitureMeshes(), true);
        if (fHits.length > 0 && fHits[0].object.userData.furnitureUid) {
          this.selectBuildObject(fHits[0].object.userData.furnitureUid);
          return;
        }
        this._dragBuildGhostToScreen(clientX, clientY);
        return;
      }
      const bHits = this.raycaster.intersectObjects(Array.from(this.placedBuildingMeshes.values()), true);
      if (bHits.length > 0 && bHits[0].object.userData.buildingUid) {
        this.selectBuildObject(bHits[0].object.userData.buildingUid);
        return;
      }
      this._dragBuildGhostToScreen(clientX, clientY);
      return;
    }

    // Mode Interior Rumah
    if (this.isIndoors) {
      if (this.homeInterior.doorMesh) {
        const dHits = this.raycaster.intersectObject(this.homeInterior.doorMesh, false);
        if (dHits.length > 0) {
          if (this.callbacks.onInteractIndoor) this.callbacks.onInteractIndoor({ type: 'exit_door', id: 'front_door' });
          return;
        }
      }
      const fHits = this.raycaster.intersectObjects(this.homeInterior.getFurnitureMeshes(), true);
      if (fHits.length > 0) {
        const uid = fHits[0].object.userData.furnitureUid;
        const furn = this.homeInterior.furnitureList.find((f) => f.uid === uid);
        if (furn) {
          this.standUp();
          this.guidePeternakTo(furn.x, furn.z);
          if (this.callbacks.onSelectFurniture) this.callbacks.onSelectFurniture(furn);
          return;
        }
      }
      if (this.homeInterior.floorMesh) {
        const gHits = this.raycaster.intersectObject(this.homeInterior.floorMesh, false);
        if (gHits.length > 0) {
          this.standUp();
          this.guidePeternakTo(gHits[0].point.x, gHits[0].point.z);
        }
      }
      return;
    }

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

    // 2. Check 3D NPCs -> walk toward villager & open dialog
    const npcHits = this.raycaster.intersectObjects(Array.from(this.npcMeshes.values()), true);
    if (npcHits.length > 0) {
      const npcId = npcHits[0].object.userData.npcId;
      if (npcId) {
        this.guideToNpc(npcId);
        if (this.callbacks.onSelectNpc) this.callbacks.onSelectNpc(npcId);
        return;
      }
    }

    // 2b. Check 3D story exploration markers -> walk toward marker & open story reader
    const visibleStoryGroups = [];
    this.storyMarkers.forEach((entry) => {
      if (entry.group.visible) visibleStoryGroups.push(entry.group);
    });
    if (visibleStoryGroups.length > 0) {
      const sHits = this.raycaster.intersectObjects(visibleStoryGroups, true);
      if (sHits.length > 0) {
        const storyId = sHits[0].object.userData.storyId;
        if (storyId) {
          this.guideToStory(storyId);
          if (this.callbacks.onSelectStory) this.callbacks.onSelectStory(storyId);
          return;
        }
      }
    }

    // 2c. Check placed buildings (Rumah Utama / Dapur Luar / Penyimpanan)
    const bList = Array.from(this.placedBuildingMeshes.values());
    if (bList.length > 0) {
      const bHits = this.raycaster.intersectObjects(bList, true);
      if (bHits.length > 0) {
        const uid = bHits[0].object.userData.buildingUid;
        if (uid) {
          const b = this.placedBuildingsRef.find((x) => x.uid === uid);
          if (b) {
            this.guidePeternakTo(b.x, b.z + 2.8);
            if (this.callbacks.onSelectBuilding) this.callbacks.onSelectBuilding(b);
            return;
          }
        }
      }
    }

    // 3. Otherwise walk directly to tapped spot on ground/hill!
    if (this.groundPlane) {
      const gHits = this.raycaster.intersectObject(this.groundPlane, false);
      if (gHits.length > 0) {
        this.guidePeternakTo(gHits[0].point.x, gHits[0].point.z);
      }
    }
  }

  _resolveObstacles(pos, prevX = pos.x, prevZ = pos.z) {
    if (this.isIndoors) {
      this.homeInterior.resolveBounds(pos);
      return;
    }
    const placedObs = this.build.active
      ? []
      : this.placedBuildingsRef
          .map((b) => {
            const def = BUILDING_MAP[b.typeId];
            if (!def || b.typeId === 'kebun_hias' || b.typeId === 'dekorasi_taman') return null;
            return { x: b.x, z: b.z, r: Math.max(0.7, (def.radius || 1.6) * 0.72) };
          })
          .filter(Boolean);
    const all = [...this.coreObstacles, ...this.chunks.getObstacles(), ...placedObs];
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
    pos.x = THREE.MathUtils.clamp(pos.x, -66, 66);
    pos.z = THREE.MathUtils.clamp(pos.z, -66, 66);

    const rid = this.chunks.getRegionIdAt(pos.x, pos.z);
    if (rid && !this.unlockedRegions.has(rid)) {
      pos.x = prevX;
      pos.z = prevZ;
      this.player.walkGoal = null;
      this.player.walkQueue = [];
      this.walkTargetRing.visible = false;
      if (this.elapsed - this.lastLockedWarn > 2.5) {
        this.lastLockedWarn = this.elapsed;
        if (this.callbacks.onLockedRegionHit) this.callbacks.onLockedRegionHit(rid);
      }
    }
  }

  _updateCameraImmediate() {
    const { theta, phi, radius, target } = this.orbit;
    let cx = target.x + radius * Math.sin(phi) * Math.sin(theta);
    let cz = target.z + radius * Math.sin(phi) * Math.cos(theta);
    const camGround = this.isIndoors ? 0 : getTerrainHeight(cx, cz);
    let cy = Math.max(camGround + 1.15, target.y + radius * Math.cos(phi));

    // Lightweight anti-clip: keep camera gently pulled clear of main barn/solid landmarks
    if (!this.orbit.overviewMode && !this.isIndoors) {
      const solidWalls = [...this.coreObstacles.slice(0, 2), ...this.chunks.getObstacles()];
      for (const o of solidWalls) {
        const dx = cx - o.x;
        const dz = cz - o.z;
        const dist = Math.hypot(dx, dz);
        const padR = o.r + 0.9;
        if (dist > 0.01 && dist < padR && cy < 4.5 + getTerrainHeight(o.x, o.z)) {
          cy = Math.max(cy, 4.6 + getTerrainHeight(o.x, o.z));
        }
      }
    }

    this.camera.position.set(cx, cy, cz);
    this.camera.lookAt(target);
  }

  // ===== FASE 7: BANGUNAN EKSTERIOR, BUILD MODE, INTERIOR RUMAH, & LIP-SYNC =====

  syncPlacedBuildings(buildings = [], homeStyle = {}) {
    this.placedBuildingsRef = Array.isArray(buildings) ? buildings : [];
    this.homeStyleRef = homeStyle || {};
    const keep = new Set();

    this.placedBuildingsRef.forEach((b) => {
      if (!b || !b.uid || !BUILDING_MAP[b.typeId]) return;
      keep.add(b.uid);
      const styleKey = b.typeId === 'rumah_utama'
        ? `${b.typeId}|${this.homeStyleRef.wallColor}|${this.homeStyleRef.roofColor}|${this.homeStyleRef.doorColor}|${this.homeStyleRef.windowStyle}`
        : b.typeId;
      let mesh = this.placedBuildingMeshes.get(b.uid);
      if (!mesh || mesh.userData.styleKey !== styleKey) {
        if (mesh) this.outdoorGroup.remove(mesh);
        mesh = createBuildingMesh(b.typeId, this.homeStyleRef, false);
        mesh.userData.buildingUid = b.uid;
        mesh.userData.buildingType = b.typeId;
        mesh.userData.styleKey = styleKey;
        mesh.traverse((ch) => {
          ch.userData.buildingUid = b.uid;
          ch.userData.buildingType = b.typeId;
        });
        this.outdoorGroup.add(mesh);
        this.placedBuildingMeshes.set(b.uid, mesh);
      }
      const gy = getTerrainHeight(b.x, b.z);
      mesh.position.set(b.x, gy, b.z);
      mesh.rotation.y = b.rot || 0;
    });

    for (const [uid, mesh] of this.placedBuildingMeshes.entries()) {
      if (!keep.has(uid)) {
        this.outdoorGroup.remove(mesh);
        this.placedBuildingMeshes.delete(uid);
      }
    }
  }

  syncHome(homeState = {}) {
    this.homeStyleRef = homeState || {};
    if (this.homeInterior) {
      this.homeInterior.syncFurniture(homeState.furniture || [], homeState);
    }
    if (this.placedBuildingsRef.length > 0) {
      this.syncPlacedBuildings(this.placedBuildingsRef, this.homeStyleRef);
    }
  }

  setCookingActive(flag) {
    this.isCookingActive = !!flag;
  }

  enterHome(homeState = {}) {
    if (this.build.active) this.exitBuildMode();
    if (!this.isIndoors) {
      this.savedOutdoorPos.copy(this.peternak.position);
    }
    this.isIndoors = true;
    this.outdoorGroup.visible = false;
    this.animalBadges.forEach((b) => { b.style.display = 'none'; });
    this.npcBadges.forEach((b) => { b.style.display = 'none'; });
    this.selectionRing.visible = false;
    this.proximityRing.visible = false;
    this.walkTargetRing.visible = false;

    this.homeInterior.group.visible = true;
    this.homeInterior.syncFurniture(homeState.furniture || [], homeState);
    this.homeStyleRef = homeState || {};

    this.player.inWater = false;
    this.player.swimming = false;
    this.player.waterDepth = 0;
    this.player.breath = 100;
    this.player.sitting = false;
    this.player.sleeping = false;
    this.player.walkGoal = null;
    this.player.walkQueue = [];
    this.player.velX = 0;
    this.player.velZ = 0;

    this.peternak.position.set(0, 0, 4.05);
    this.peternak.rotation.y = Math.PI;
    this.orbit.overviewMode = false;
    this.orbit.charFocus = false;
    this.orbit.goalTheta = 0;
    this.orbit.goalPhi = 0.84;
    this.orbit.goalRadius = 11.8;

    this.scene.background.setHex(0x2b241f);
    this.renderer.setClearColor(0x2b241f, 1);
    if (this.scene.fog) {
      this.scene.fog.color.setHex(0x2b241f);
      this.scene.fog.near = 22;
      this.scene.fog.far = 48;
    }

    this.currentRoom = this.homeInterior.getRoomAt(this.peternak.position.x, this.peternak.position.z);
    this.lastRoomId = this.currentRoom.id;
    this.lastNearbyKey = '';
    audio.setIndoorMode(true);
    audio.play('door_open');
    if (this.callbacks.onRoomChange) this.callbacks.onRoomChange(this.currentRoom);
    if (this.callbacks.onIndoorChange) this.callbacks.onIndoorChange(true, this.currentRoom);
    if (this.callbacks.onWaterStateChange) {
      this.callbacks.onWaterStateChange({ inWater: false, swimming: false, depth: 0, breath: 100, body: null });
    }
  }

  exitHome() {
    if (this.build.active) this.exitBuildMode();
    if (!this.isIndoors) return;
    this.isIndoors = false;
    this.homeInterior.group.visible = false;
    this.outdoorGroup.visible = true;
    this.player.sitting = false;
    this.player.sleeping = false;
    this.player.walkGoal = null;
    this.player.walkQueue = [];
    this.currentRoom = null;
    this.lastRoomId = '';
    this.lastNearbyKey = '';

    const homeB = this.placedBuildingsRef.find((b) => b.typeId === 'rumah_utama');
    const outX = homeB ? homeB.x + Math.sin(homeB.rot || 0) * 3.8 : this.savedOutdoorPos.x;
    const outZ = homeB ? homeB.z + Math.cos(homeB.rot || 0) * 3.8 : this.savedOutdoorPos.z;
    this.peternak.position.set(outX, getTerrainHeight(outX, outZ), outZ);
    this.peternak.rotation.y = homeB ? (homeB.rot || 0) : 0;

    this.orbit.goalRadius = 15.0;
    this.orbit.goalPhi = 0.92;
    audio.setIndoorMode(false);
    audio.play('door_open');
    this.syncEnvironment({
      dayProgress: this.envState.dayProgress,
      weather: this.envState.weather,
      season: this.envState.season
    });
    if (this.callbacks.onIndoorChange) this.callbacks.onIndoorChange(false, null);
  }

  sitOnFurniture(furn) {
    if (!furn) return;
    this.player.sitting = true;
    this.player.sleeping = false;
    this.player.walkGoal = null;
    this.player.velX = 0;
    this.player.velZ = 0;
    this.peternak.position.set(furn.x, 0.08, furn.z);
    this.peternak.rotation.y = furn.rot || 0;
    this.player.exprOverride = 'senang';
    this.player.exprTimer = 3.0;
    audio.play('click');
  }

  standUp() {
    if (this.player.sitting || this.player.sleeping) {
      this.player.sitting = false;
      this.player.sleeping = false;
      this.peternak.position.y = this.isIndoors ? 0 : getTerrainHeight(this.peternak.position.x, this.peternak.position.z);
    }
  }

  lieInBed(bed) {
    if (!bed) return;
    this.player.sleeping = true;
    this.player.sitting = false;
    this.player.walkGoal = null;
    this.player.velX = 0;
    this.player.velZ = 0;
    this.peternak.position.set(bed.x, 0.42, bed.z);
    this.peternak.rotation.y = (bed.rot || 0) + Math.PI;
    this.player.exprOverride = 'mengantuk';
    this.player.exprTimer = 2.6;
  }

  triggerNpcSpeech(npcId, durationSec = 1.4) {
    const mesh = this.npcMeshes.get(npcId);
    if (!mesh) return;
    mesh.userData.npcSpeakTimer = Math.max(0.5, durationSec);
  }

  _clearBuildGhost() {
    if (this.build.ghost) {
      this.scene.remove(this.build.ghost);
      this.build.ghost = null;
    }
  }

  enterBuildMode(scope = null) {
    const resolvedScope = scope || (this.isIndoors ? 'indoor' : 'outdoor');
    if (resolvedScope === 'indoor' && !this.isIndoors) return;
    if (resolvedScope === 'outdoor' && this.isIndoors) this.exitHome();
    this.build.active = true;
    this.build.scope = resolvedScope;
    this.build.mode = 'place';
    this.build.selectedUid = null;
    this.build.typeId = resolvedScope === 'indoor' ? 'kursi_kayu' : 'kandang_ayam';
    this.build.rot = 0;
    this.orbit.overviewMode = false;
    this.orbit.charFocus = false;
    this.player.walkGoal = null;
    this.player.velX = 0;
    this.player.velZ = 0;

    if (resolvedScope === 'indoor') {
      this.build.x = 0.2;
      this.build.z = 2.8;
      this.orbit.goalPhi = 0.72;
      this.orbit.goalRadius = 13.5;
    } else {
      this.build.x = THREE.MathUtils.clamp(this.peternak.position.x + 3.6, -42, 42);
      this.build.z = THREE.MathUtils.clamp(this.peternak.position.z + 2.6, -42, 42);
      this.orbit.goalPhi = 0.76;
      this.orbit.goalRadius = 18.5;
    }
    this._rebuildBuildGhost();
    if (this.callbacks.onBuildSelectionChange) this.callbacks.onBuildSelectionChange(this.getBuildPlacementState());
  }

  exitBuildMode() {
    this._clearBuildGhost();
    this.build.active = false;
    this.build.selectedUid = null;
    this.build.typeId = null;
    this.build.dragging = false;
    this.orbit.goalRadius = this.isIndoors ? 11.8 : 15.0;
    this.orbit.goalPhi = this.isIndoors ? 0.84 : 0.92;
    if (this.callbacks.onBuildSelectionChange) this.callbacks.onBuildSelectionChange(this.getBuildPlacementState());
  }

  setBuildPreview(typeId) {
    if (!this.build.active) return;
    const ok = this.build.scope === 'indoor' ? !!FURNITURE_MAP[typeId] : !!BUILDING_MAP[typeId];
    if (!ok) return;
    this.build.mode = 'place';
    this.build.selectedUid = null;
    this.build.typeId = typeId;
    this._rebuildBuildGhost();
    if (this.callbacks.onBuildSelectionChange) this.callbacks.onBuildSelectionChange(this.getBuildPlacementState());
  }

  selectBuildObject(uid) {
    if (!this.build.active) return;
    const list = this.build.scope === 'indoor' ? (this.homeInterior.furnitureList || []) : this.placedBuildingsRef;
    const found = list.find((item) => item.uid === uid);
    if (!found) return;
    this.build.mode = 'move';
    this.build.selectedUid = found.uid;
    this.build.typeId = found.typeId;
    this.build.x = found.x;
    this.build.z = found.z;
    this.build.rot = found.rot || 0;
    this._rebuildBuildGhost();
    audio.play('click');
    if (this.callbacks.onBuildSelectionChange) this.callbacks.onBuildSelectionChange(this.getBuildPlacementState());
  }

  nudgeBuildObject(dx, dz) {
    if (!this.build.active || !this.build.typeId) return;
    const limit = this.build.scope === 'indoor' ? 5.9 : 44;
    this.build.x = THREE.MathUtils.clamp(this.build.x + dx, -limit, limit);
    this.build.z = THREE.MathUtils.clamp(this.build.z + dz, -limit, limit);
    this._updateBuildGhost();
    if (this.callbacks.onBuildSelectionChange) this.callbacks.onBuildSelectionChange(this.getBuildPlacementState());
  }

  rotateBuildObject(deltaRad = Math.PI / 4) {
    if (!this.build.active || !this.build.typeId) return;
    this.build.rot = (this.build.rot + deltaRad) % (Math.PI * 2);
    this._updateBuildGhost();
    audio.play('build_rotate');
    if (this.callbacks.onBuildSelectionChange) this.callbacks.onBuildSelectionChange(this.getBuildPlacementState());
  }

  _dragBuildGhostToScreen(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const targetPlane = this.build.scope === 'indoor' ? this.homeInterior.floorMesh : this.groundPlane;
    if (!targetPlane) return;
    const hits = this.raycaster.intersectObject(targetPlane, false);
    if (hits.length > 0) {
      const pt = hits[0].point;
      const limit = this.build.scope === 'indoor' ? 5.9 : 44;
      this.build.x = THREE.MathUtils.clamp(Math.round(pt.x * 2) / 2, -limit, limit);
      this.build.z = THREE.MathUtils.clamp(Math.round(pt.z * 2) / 2, -limit, limit);
      this._updateBuildGhost();
      if (this.callbacks.onBuildSelectionChange) this.callbacks.onBuildSelectionChange(this.getBuildPlacementState());
    }
  }

  _rebuildBuildGhost() {
    this._clearBuildGhost();
    if (!this.build.typeId) return;
    const mesh = this.build.scope === 'indoor'
      ? createFurnitureMesh(this.build.typeId, this.homeStyleRef, true)
      : createBuildingMesh(this.build.typeId, this.homeStyleRef, true);
    this.build.ghost = mesh;
    this.scene.add(mesh);
    this._updateBuildGhost();
  }

  validateBuildPlacement(x, z, typeId, ignoreUid = null) {
    if (this.build.scope === 'indoor') {
      const def = FURNITURE_MAP[typeId];
      if (!def) return false;
      const hw = (def.w || 1) * 0.45;
      const hd = (def.d || 1) * 0.45;
      if (x - hw < HOME_BOUNDS.minX + 0.1 || x + hw > HOME_BOUNDS.maxX - 0.1) return false;
      if (z - hd < HOME_BOUNDS.minZ + 0.1 || z + hd > HOME_BOUNDS.maxZ - 0.1) return false;
      if (Math.hypot(x - HOME_DOOR_POS.x, z - HOME_DOOR_POS.z) < 1.35) return false;
      if (def.interact !== 'decor') {
        for (const f of (this.homeInterior.furnitureList || [])) {
          if (f.uid === ignoreUid) continue;
          const oDef = FURNITURE_MAP[f.typeId];
          if (!oDef || oDef.interact === 'decor') continue;
          if (Math.hypot(x - f.x, z - f.z) < Math.max(def.w, oDef.w) * 0.55) return false;
        }
      }
      return true;
    }

    const def = BUILDING_MAP[typeId];
    if (!def) return false;
    const r = def.radius || 2.0;
    if (Math.abs(x) > 45 || Math.abs(z) > 45) return false;
    if (isNearWater(x, z, r * 0.5 + 1.0)) return false;
    if (inPenRect(x, z, r * 0.45)) return false;
    for (const o of this.coreObstacles) {
      if (Math.hypot(x - o.x, z - o.z) < o.r + r * 0.72) return false;
    }
    for (const fp of FARM_PLOTS) {
      if (Math.hypot(x - fp.x, z - fp.z) < 1.55 + r * 0.55) return false;
    }
    for (const b of this.placedBuildingsRef) {
      if (b.uid === ignoreUid) continue;
      const oDef = BUILDING_MAP[b.typeId];
      if (Math.hypot(x - b.x, z - b.z) < ((oDef?.radius || 1.8) + r) * 0.68) return false;
    }
    return true;
  }

  _updateBuildGhost() {
    if (!this.build.ghost) return;
    const y = this.build.scope === 'indoor' ? 0.03 : getTerrainHeight(this.build.x, this.build.z) + 0.03;
    this.build.ghost.position.set(this.build.x, y, this.build.z);
    this.build.ghost.rotation.y = this.build.rot;
    this.build.valid = this.validateBuildPlacement(this.build.x, this.build.z, this.build.typeId, this.build.selectedUid);
    setGhostState(this.build.ghost, this.build.valid);
  }

  getBuildPlacementState() {
    return {
      active: this.build.active,
      scope: this.build.scope,
      mode: this.build.mode,
      typeId: this.build.typeId,
      selectedUid: this.build.selectedUid,
      x: +this.build.x.toFixed(2),
      z: +this.build.z.toFixed(2),
      rot: +this.build.rot.toFixed(3),
      valid: this.build.valid
    };
  }

  getDebugStats() {
    return {
      player: {
        x: +this.peternak.position.x.toFixed(1),
        y: +this.peternak.position.y.toFixed(2),
        z: +this.peternak.position.z.toFixed(1)
      },
      crouching: this.player.crouching,
      expression: this.player.exprOverride || this._charConfig.expression || 'senang',
      npcCount: this.npcMeshes.size,
      storyMarkersCount: this.storyMarkers.size,
      zone: this.isIndoors ? (this.currentRoom?.name || 'Rumah Utama') : this.lastZoneName,
      region: this.lastRegionId,
      weather: this.envState.weather,
      plotCount: this.plotsStateRef.length,
      quality: this.settings.quality,
      targetFps: this.settings.targetFps,
      animalCount: this.animalsStateRef.length,
      species: [...new Set(this.animalsStateRef.map((a) => a.species))],
      chunks: this.chunks.getStats(),
      buildMode: this.build.active,
      buildScope: this.build.scope,
      isIndoors: this.isIndoors,
      currentRoom: this.currentRoom?.id || null,
      placedBuildingsCount: this.placedBuildingsRef.length,
      waterState: {
        inWater: this.player.inWater,
        swimming: this.player.swimming,
        depth: +this.player.waterDepth.toFixed(2),
        breath: Math.round(this.player.breath),
        body: this.player.waterBody
      }
    };
  }

  _getSurfaceAt(x, z) {
    if (this.isIndoors) return 'wood';
    if (getBridgeAt(x, z)) return 'wood';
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
    const activeSpeed = this.player.crouching
      ? this.player.crouchSpeed
      : this.player.running
        ? this.player.runSpeed
        : this.player.speed;
    let wantVx = 0;
    let wantVz = 0;

    if (!this.orbit.overviewMode && !this.orbit.charFocus && !this.build.active && inputLen > 0.06) {
      this.standUp();
      const clampLen = Math.min(1, inputLen);
      const nx = ix / inputLen;
      const ny = iy / inputLen;
      const sinT = Math.sin(this.orbit.theta);
      const cosT = Math.cos(this.orbit.theta);
      wantVx = (nx * cosT + ny * sinT) * activeSpeed * clampLen;
      wantVz = (-nx * sinT + ny * cosT) * activeSpeed * clampLen;
      this.player.walkGoal = null;
      this.player.walkQueue = [];
      this.walkTargetRing.visible = false;
    } else if (!this.orbit.overviewMode && !this.orbit.charFocus && !this.build.active && this.player.walkGoal) {
      const dx = this.player.walkGoal.x - this.peternak.position.x;
      const dz = this.player.walkGoal.z - this.peternak.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.45) {
        const spd = dist < 1.8 && this.player.walkQueue.length === 0 ? activeSpeed * (dist / 1.8) : activeSpeed;
        wantVx = (dx / dist) * Math.max(1.2, spd);
        wantVz = (dz / dist) * Math.max(1.2, spd);
      } else if (this.player.walkQueue.length > 0) {
        this.player.walkGoal = this.player.walkQueue.shift();
      } else {
        this.player.walkGoal = null;
        this.walkTargetRing.visible = false;
      }
    }

    // Smooth slope-aware velocity damping & climbable hill/bridge/water height tracking
    const prevX = this.peternak.position.x;
    const prevZ = this.peternak.position.z;
    const wantLen = Math.hypot(wantVx, wantVz);
    const slope = (!this.isIndoors && wantLen > 0.2) ? getTerrainSlope(prevX, prevZ, wantVx / wantLen, wantVz / wantLen) : 0;
    const waterSlow = (!this.isIndoors && this.player.inWater) ? (this.player.waterDepth > 0.25 ? 0.72 : 0.88) : 1.0;
    const slopeMult = THREE.MathUtils.clamp(1 - slope * 0.32, 0.74, 1.08) * waterSlow;
    this.player.velX = damp(this.player.velX, wantVx * slopeMult, 8.5, dt);
    this.player.velZ = damp(this.player.velZ, wantVz * slopeMult, 8.5, dt);
    if (!this.player.sitting && !this.player.sleeping && !this.player.drowning) {
      this.peternak.position.x += this.player.velX * dt;
      this.peternak.position.z += this.player.velZ * dt;
    }

    // Fisika air sungai panjang, Danau Biru, Laut Pelabuhan, arus, berenang & batas napas
    let groundY = this.isIndoors ? 0 : getTerrainHeight(this.peternak.position.x, this.peternak.position.z);
    if (!this.isIndoors) {
      const wBefore = getWaterInfo(this.peternak.position.x, this.peternak.position.z);
      if (wBefore.onBridge) {
        groundY = Math.max(groundY, wBefore.deckY);
        this.player.inWater = false;
        this.player.swimming = false;
        this.player.waterDepth = 0;
        this.player.waterBody = null;
        this.player.breath = Math.min(100, this.player.breath + 30 * dt);
      } else if (wBefore.inWater) {
        if (!this.player.inWater) {
          audio.play('water_splash', { volume: 0.72 });
          this.spawnParticles('water', new THREE.Vector3(this.peternak.position.x, wBefore.waterY + 0.15, this.peternak.position.z));
        }
        // Arus sungai membawa Peternak perlahan ke hilir
        if (Math.hypot(wBefore.flowX, wBefore.flowZ) > 0.01 && !this.player.drowning) {
          this.peternak.position.x += wBefore.flowX * dt;
          this.peternak.position.z += wBefore.flowZ * dt;
        }
        const wNow = getWaterInfo(this.peternak.position.x, this.peternak.position.z);
        this.player.inWater = wNow.inWater;
        this.player.waterDepth = wNow.depth;
        this.player.waterBody = wNow.body;
        this.player.swimming = wNow.depth > 0.48;
        const bob = this.player.swimming ? Math.sin(this.elapsed * 3.8) * 0.06 : 0;
        const targetWaterY = this.player.swimming ? wNow.waterY - 0.56 + bob : groundY;
        groundY = Math.max(groundY, targetWaterY);

        if (this.player.swimming && Math.hypot(this.player.velX, this.player.velZ) > 0.4) {
          this.player.swimSfxTimer -= dt;
          if (this.player.swimSfxTimer <= 0) {
            this.player.swimSfxTimer = 0.65;
            audio.play('water_swim', { volume: 0.48 });
            this.spawnParticles('water', new THREE.Vector3(this.peternak.position.x, wNow.waterY + 0.08, this.peternak.position.z));
          }
        }

        if (wNow.depth > 0.62) {
          this.player.breath = Math.max(0, this.player.breath - 11.5 * dt);
          if (this.player.breath < 65) {
            this.player.bubbleSfxTimer -= dt;
            if (this.player.bubbleSfxTimer <= 0) {
              this.player.bubbleSfxTimer = 1.55;
              audio.play('water_bubbles', { volume: 0.55 });
              this.spawnParticles('water', new THREE.Vector3(this.peternak.position.x, wNow.waterY + 0.14, this.peternak.position.z));
            }
          }
          if (this.player.breath <= 0 && !this.player.drowning) {
            this.player.drowning = true;
            this.player.drownTimer = 0.85;
            audio.play('water_splash', { volume: 0.85 });
          }
        } else {
          this.player.breath = Math.min(100, this.player.breath + 26 * dt);
        }

        if (this.player.drowning) {
          this.player.drownTimer -= dt;
          groundY = wNow.waterY - 1.15;
          if (this.player.drownTimer <= 0) {
            this.player.drowning = false;
            this.player.inWater = false;
            this.player.swimming = false;
            this.player.waterDepth = 0;
            this.player.breath = 100;
            this.peternak.position.set(wNow.bankX, getTerrainHeight(wNow.bankX, wNow.bankZ), wNow.bankZ);
            groundY = this.peternak.position.y;
            this.player.velX = 0;
            this.player.velZ = 0;
            this.player.walkGoal = null;
            if (this.callbacks.onWaterRescue) this.callbacks.onWaterRescue(wNow.body);
          }
        }
      } else {
        this.player.inWater = false;
        this.player.swimming = false;
        this.player.waterDepth = 0;
        this.player.waterBody = null;
        this.player.drowning = false;
        this.player.breath = Math.min(100, this.player.breath + 32 * dt);
      }
      audio.setWaterProximity(wBefore.distToWater);
    }

    this._resolveObstacles(this.peternak.position, prevX, prevZ);
    if (!this.isIndoors && !this.player.inWater && !this.player.sitting && !this.player.sleeping) {
      const wb = getWaterInfo(this.peternak.position.x, this.peternak.position.z);
      groundY = wb.onBridge ? wb.deckY : getTerrainHeight(this.peternak.position.x, this.peternak.position.z);
    }

    if (this.player.sitting) {
      this.peternak.position.y = damp(this.peternak.position.y, 0.08, 12, dt);
    } else if (this.player.sleeping) {
      this.peternak.position.y = damp(this.peternak.position.y, 0.42, 12, dt);
    } else {
      this.peternak.position.y = damp(this.peternak.position.y, groundY, 16, dt);
    }

    if (!this.isIndoors && this.peternak.position.y >= 1.4 && !this.player.climbedNotified) {
      this.player.climbedNotified = true;
      if (this.callbacks.onHillClimbed) this.callbacks.onHillClimbed();
    }

    // Emit water HUD update only when changed
    const wKey = `${this.player.inWater ? 1 : 0}:${this.player.swimming ? 1 : 0}:${Math.round(this.player.breath)}:${this.player.waterBody || ''}`;
    if (wKey !== this._lastWaterKey) {
      this._lastWaterKey = wKey;
      if (this.callbacks.onWaterStateChange) {
        this.callbacks.onWaterStateChange({
          inWater: this.player.inWater,
          swimming: this.player.swimming,
          depth: this.player.waterDepth,
          breath: Math.round(this.player.breath),
          body: this.player.waterBody
        });
      }
    }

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
    if (curSpeed > 0.25 && !this.orbit.charFocus && !this.player.sitting && !this.player.sleeping) {
      const targetAngle = Math.atan2(this.player.velX, this.player.velZ);
      this.peternak.rotation.y = dampAngle(this.peternak.rotation.y, targetAngle, 10.5, dt);
    }

    // Sync footsteps & landing sound with locomotion + notify nearby animals
    const ppx = this.peternak.position.x;
    const ppy = this.peternak.position.y;
    const ppz = this.peternak.position.z;
    if (this.player.justLanded && !this.player.swimming) {
      audio.playFootstep(this._getSurfaceAt(ppx, ppz), true);
      if (!this.isIndoors) this.emitSound(ppx, ppz, 0.85);
    }
    if (!this.orbit.overviewMode && !this.player.airborne && !this.player.swimming && !this.player.sitting && !this.player.sleeping && curSpeed > 0.35) {
      this.player.stepDist = (this.player.stepDist || 0) + curSpeed * dt;
      const stepStride = this.player.running && curSpeed > 4.2 ? 1.75 : this.player.crouching ? 1.1 : 1.35;
      if (this.player.stepDist >= stepStride) {
        this.player.stepDist -= stepStride;
        audio.playFootstep(this._getSurfaceAt(ppx, ppz), this.player.running && curSpeed > 4.2);
        if (!this.isIndoors && this.player.running && curSpeed > 5.0 && Math.random() < 0.35) {
          this.emitSound(ppx, ppz, 0.65);
        }
      }
    } else if (curSpeed <= 0.35) {
      this.player.stepDist = 0.7;
    }

    // Spatial audio listener
    audio.setListener(ppx, ppz, this.orbit.theta);

    if (this.player.actionTimer > 0) {
      this.player.actionTimer -= dt;
      if (this.player.actionTimer <= 0) this.player.actionName = 'none';
    }
    if (this.player.exprTimer > 0) {
      this.player.exprTimer -= dt;
      if (this.player.exprTimer <= 0) this.player.exprOverride = null;
    }
    const hourNow = (6 + (this.envState.dayProgress || 0) * 24) % 24;
    const anyPoisoned = this.animalsStateRef.some((a) => a.status === 'poisoned');
    const activeExpr = this.player.exprOverride
      ? this.player.exprOverride
      : this.player.drowning
        ? 'kaget'
        : this.player.airborne
          ? 'semangat'
          : this.player.crouching
            ? 'fokus'
            : this.player.sleeping
              ? 'mengantuk'
              : anyPoisoned
                ? 'cemas'
                : ((hourNow >= 21 || hourNow < 5) && curSpeed < 0.25)
                  ? 'mengantuk'
                  : (this._charConfig.expression || 'senang');

    updateCharacterAnimation(
      this.peternak,
      {
        speedRatio: Math.min(1, curSpeed / Math.max(0.1, activeSpeed)),
        running: this.player.running && curSpeed > 1.0,
        crouching: this.player.crouching,
        swimming: this.player.swimming,
        sitting: this.player.sitting,
        sleeping: this.player.sleeping,
        slope,
        airborne: this.player.airborne,
        jumpY: this.player.jumpY,
        action: this.player.actionName,
        justLanded: this.player.justLanded,
        expression: activeExpr
      },
      dt,
      this.elapsed
    );

    // 2. Smooth third-person camera follow + zoom + hill elevation
    const o = this.orbit;
    o.theta = damp(o.theta, o.goalTheta, 8.5, dt);
    o.radius = damp(o.radius, o.goalRadius, 7.5, dt);
    const dynamicPhi = o.charFocus
      ? o.goalPhi
      : o.goalRadius < 11.5
        ? Math.min(o.goalPhi, 0.86)
        : o.goalPhi;
    o.phi = damp(o.phi, dynamicPhi, 7.5, dt);

    const focusX = this.build.active
      ? (this.build.scope === 'indoor' ? 0 : this.build.x)
      : o.overviewMode ? 0.5 : ppx + (o.charFocus ? 0 : this.player.velX * 0.24);
    const focusZ = this.build.active
      ? (this.build.scope === 'indoor' ? 0.5 : this.build.z)
      : o.overviewMode ? 0.0 : ppz + (o.charFocus ? 0 : this.player.velZ * 0.24);
    const focusY = this.build.active
      ? (this.build.scope === 'indoor' ? 0.6 : getTerrainHeight(this.build.x, this.build.z) + 0.8)
      : o.overviewMode ? 1.1 : o.charFocus ? ppy + 0.52 - (this.player.crouching ? 0.22 : 0) : ppy + 1.2 - (this.player.crouching ? 0.2 : 0) + this.player.jumpY * 0.25;
    o.target.x = damp(o.target.x, focusX, o.overviewMode ? 3.5 : 6.8, dt);
    o.target.y = damp(o.target.y, focusY, 6.5, dt);
    o.target.z = damp(o.target.z, focusZ, o.overviewMode ? 3.5 : 6.8, dt);
    this._updateCameraImmediate();

    // Gently move directional sunlight shadow box with Peternak following dynamic sun arc
    this.sun.position.set(ppx + (this._sunOffsetX ?? 16), ppy + (this._sunOffsetY ?? 26), ppz + 14);
    this.sun.target.position.set(ppx, ppy, ppz);

    // Branch khusus interior rumah (ringan: lewati rumput/hewan/NPC/chunk luar)
    if (this.isIndoors) {
      this.homeInterior.update(dt, this.elapsed, this.isCookingActive);
      const room = this.homeInterior.getRoomAt(ppx, ppz);
      if (room && room.id !== this.lastRoomId) {
        this.lastRoomId = room.id;
        this.currentRoom = room;
        if (this.callbacks.onRoomChange) this.callbacks.onRoomChange(room);
      }
      const nearbyIndoor = this.build.active ? null : this.homeInterior.getNearbyInteractable(ppx, ppz);
      if (nearbyIndoor) {
        this.proximityRing.visible = true;
        const rx = nearbyIndoor.type === 'exit_door' ? HOME_DOOR_POS.x : nearbyIndoor.data.x;
        const rz = nearbyIndoor.type === 'exit_door' ? HOME_DOOR_POS.z : nearbyIndoor.data.z;
        this.proximityRing.position.set(rx, 0.04, rz);
        const s = 1.1 + Math.sin(this.elapsed * 4.5) * 0.08;
        this.proximityRing.scale.set(s, s, 1);
      } else {
        this.proximityRing.visible = false;
      }
      const iKey = nearbyIndoor ? `${nearbyIndoor.type}:${nearbyIndoor.id}` : '';
      if (iKey !== this.lastNearbyKey) {
        this.lastNearbyKey = iKey;
        if (this.callbacks.onProximityChange) this.callbacks.onProximityChange(nearbyIndoor);
      }
      return;
    }

    if (this.workshopWheel && this.isCraftingActive) {
      this.workshopWheel.rotation.x += dt * 2.4;
    }
    this.plotGroups.forEach((entry) => {
      if (entry.readyRing.visible) {
        const s = 0.92 + Math.sin(this.elapsed * 5) * 0.1;
        entry.readyRing.scale.set(s, s, 1);
      }
    });

    if (this.weatherPoints && this.weatherPoints.visible) {
      const posAttr = this.weatherPoints.geometry.attributes.position;
      const arr = posAttr.array;
      const wType = this.envState.weather;
      const px0 = this.peternak.position.x;
      const pz0 = this.peternak.position.z;
      for (let i = 0; i < this.weatherData.length; i++) {
        const d = this.weatherData[i];
        if (wType === 'bersalju') {
          d.y -= 2.2 * d.spd * dt;
          d.x += Math.sin(this.elapsed * 1.6 + i) * 0.6 * dt;
        } else if (wType === 'berangin') {
          d.x += 9.5 * d.spd * dt;
          d.y -= 0.7 * dt;
        } else {
          const fallSpd = wType === 'hujan_deras' ? 16 : 11;
          d.y -= fallSpd * d.spd * dt;
          d.x -= 1.5 * dt;
        }
        if (d.y < 0.1) d.y = 13.5;
        if (d.x - px0 > 16) d.x -= 32;
        else if (d.x - px0 < -16) d.x += 32;
        if (d.z - pz0 > 16) d.z -= 32;
        else if (d.z - pz0 < -16) d.z += 32;
        arr[i * 3] = d.x;
        arr[i * 3 + 1] = d.y;
        arr[i * 3 + 2] = d.z;
      }
      posAttr.needsUpdate = true;
    }

    if (this.cloudGroup) {
      this.cloudGroup.position.x = this.peternak.position.x * 0.65;
      this.cloudGroup.position.z = this.peternak.position.z * 0.65;
    }
    this.clouds.forEach((c) => {
      c.position.x += c.userData.speed * dt;
      if (c.position.x > 34) c.position.x = -34;
    });

    // Animasi aliran sungai panjang (UV scroll + busa mengalir)
    if (this.riverSys) {
      animateLongRiver(this.riverSys, dt);
    }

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

    // Check region & zone change
    const regionId = this.chunks.getRegionIdAt(ppx, ppz);
    if (regionId !== this.lastRegionId) {
      this.lastRegionId = regionId;
      if (this.callbacks.onRegionChange) this.callbacks.onRegionChange(regionId);
    }
    const zoneName = this.chunks.getZoneName(ppx, ppz);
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
            const topSafe = w <= 720 ? 58 : 54;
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

    // 4b. Smoothly update 3D NPCs (routines, terrain height, greeting & floating badges)
    let closestNpc = null;
    let closestNpcDist = 3.1;
    const npcVisibleBadges = [];
    this.npcMeshes.forEach((mesh, id) => {
      const u = mesh.userData;
      const target = u.npcTarget;
      const dx = target.x - mesh.position.x;
      const dz = target.z - mesh.position.z;
      const distGoal = Math.hypot(dx, dz);
      let speedRatio = 0;
      if (distGoal > 0.35) {
        const step = Math.min(distGoal, u.npcSpeed * dt);
        mesh.position.x += (dx / distGoal) * step;
        mesh.position.z += (dz / distGoal) * step;
        mesh.rotation.y = dampAngle(mesh.rotation.y, Math.atan2(dx, dz), 6.0, dt);
        speedRatio = 0.72;
      }
      mesh.position.y = damp(mesh.position.y, getTerrainHeight(mesh.position.x, mesh.position.z), 14, dt);

      const pd = Math.hypot(mesh.position.x - ppx, mesh.position.z - ppz);
      if (pd < closestNpcDist) {
        closestNpcDist = pd;
        closestNpc = { type: 'npc', id, data: u.npcMeta, pos: mesh.position, distance: pd };
      }

      if (u.npcExprTimer > 0) {
        u.npcExprTimer -= dt;
        if (u.npcExprTimer <= 0) u.npcExpr = null;
      }
      if (u.npcActionTimer > 0) {
        u.npcActionTimer -= dt;
        if (u.npcActionTimer <= 0) u.npcAction = null;
      }
      if (u.npcSpeakTimer > 0) {
        u.npcSpeakTimer -= dt;
        if (u.npcSpeakTimer < 0) u.npcSpeakTimer = 0;
      }

      let activeAction = u.npcAction || u.npcActivity || 'idle';
      let activeExpr = u.npcExpr || u.npcMeta?.appearance?.expression || 'senang';
      if (pd < 3.4 && distGoal <= 0.35) {
        mesh.rotation.y = dampAngle(mesh.rotation.y, Math.atan2(ppx - mesh.position.x, ppz - mesh.position.z), 6.0, dt);
        if (!u.npcAction) activeAction = 'greeting';
        if (!u.npcExpr) activeExpr = 'senang';
      }

      updateCharacterAnimation(
        mesh,
        {
          speedRatio,
          running: false,
          crouching: false,
          slope: 0,
          airborne: false,
          jumpY: 0,
          action: speedRatio > 0.1 ? 'none' : activeAction,
          justLanded: false,
          expression: activeExpr,
          speaking: (u.npcSpeakTimer || 0) > 0
        },
        dt,
        this.elapsed
      );

      const badge = this.npcBadges.get(id);
      if (badge) {
        if (pd > 26 || this.orbit.overviewMode) {
          badge.style.display = 'none';
        } else {
          projVec.copy(mesh.position);
          projVec.y += 2.25 * (u.npcMeta?.scale || 1);
          projVec.project(this.camera);
          if (projVec.z > 1) {
            badge.style.display = 'none';
          } else {
            const sx = (projVec.x * 0.5 + 0.5) * w;
            const sy = (-projVec.y * 0.5 + 0.5) * h;
            const topSafe = w <= 720 ? 58 : 54;
            if (sy < topSafe || sy > h - 20 || sx < 10 || sx > w - 10) {
              badge.style.display = 'none';
            } else {
              npcVisibleBadges.push({ badge, x: sx, y: sy });
            }
          }
        }
      }
    });
    npcVisibleBadges.forEach(({ badge, x, y }) => {
      badge.style.display = 'flex';
      badge.style.transform = `translate(-50%, -100%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    });

    // 4c. Animate 3D story exploration markers (gently bobbing glowing scroll orbs)
    let closestStory = null;
    let closestStoryDist = Infinity;
    this.storyMarkers.forEach((entry, id) => {
      if (!entry.group.visible) return;
      entry.orb.position.y = 1.48 + Math.sin(this.elapsed * 2.6 + entry.phase) * 0.1;
      entry.orb.rotation.y = this.elapsed * 1.1 + entry.phase;
      const d = Math.hypot(entry.data.x - ppx, entry.data.z - ppz);
      if (d < entry.data.radius && d < closestStoryDist) {
        closestStoryDist = d;
        closestStory = { type: 'story', id, data: entry.data, distance: d };
      }
    });

    // 5. Proximity detection (closest among NPC, animal, story marker, building, farm plot, or world station)
    let nearby = null;
    if (!this.orbit.overviewMode && !this.build.active) {
      let closestBuilding = null;
      let closestBuildingDist = Infinity;
      for (const b of this.placedBuildingsRef) {
        const def = BUILDING_MAP[b.typeId];
        if (!def || (!def.enterable && !def.cookable && !def.storage)) continue;
        const d = Math.hypot(b.x - ppx, b.z - ppz);
        const reach = (def.radius || 2.0) + 2.4;
        if (d < reach && d < closestBuildingDist) {
          closestBuildingDist = d;
          closestBuilding = { type: 'building', id: b.uid, data: { ...b, def }, pos: { x: b.x, z: b.z }, distance: d };
        }
      }
      let closestPlot = null;
      let closestPlotDist = 2.15;
      for (const fp of FARM_PLOTS) {
        const d = Math.hypot(fp.x - ppx, fp.z - ppz);
        if (d < closestPlotDist) {
          const pData = this.plotsStateRef.find((p) => p.id === fp.id);
          if (pData) {
            closestPlotDist = d;
            closestPlot = { type: 'plot', id: fp.id, data: pData, pos: fp, distance: d };
          }
        }
      }
      const rawStation = this.chunks.getNearbyStation(ppx, ppz);
      const stationCandidate = rawStation ? { type: 'station', id: rawStation.id, data: rawStation, distance: rawStation.distance } : null;
      const candidates = [closestNpc, closestAnimal, closestStory, closestBuilding, closestPlot, stationCandidate].filter(Boolean);
      candidates.sort((a, b) => a.distance - b.distance);
      if (candidates.length > 0) {
        const winner = candidates[0];
        nearby = winner;
        this.proximityRing.visible = true;
        if (winner.type === 'npc') {
          this.proximityRing.position.set(winner.pos.x, getTerrainHeight(winner.pos.x, winner.pos.z) + 0.05, winner.pos.z);
          const s = 1.05 + Math.sin(this.elapsed * 4.5) * 0.08;
          this.proximityRing.scale.set(s, s, 1);
        } else if (winner.type === 'animal') {
          this.proximityRing.position.set(winner.pos.x, getTerrainHeight(winner.pos.x, winner.pos.z) + 0.05, winner.pos.z);
          const s = winner.radius * (1.02 + Math.sin(this.elapsed * 5) * 0.06);
          this.proximityRing.scale.set(s, s, 1);
        } else if (winner.type === 'story') {
          this.proximityRing.position.set(winner.data.x, getTerrainHeight(winner.data.x, winner.data.z) + 0.05, winner.data.z);
          const s = 1.2 + Math.sin(this.elapsed * 4.4) * 0.09;
          this.proximityRing.scale.set(s, s, 1);
        } else if (winner.type === 'building') {
          this.proximityRing.position.set(winner.pos.x, getTerrainHeight(winner.pos.x, winner.pos.z) + 0.06, winner.pos.z);
          const s = ((winner.data.def?.radius || 2.0) + 0.3) * (1.0 + Math.sin(this.elapsed * 4.2) * 0.05);
          this.proximityRing.scale.set(s, s, 1);
        } else if (winner.type === 'plot') {
          this.proximityRing.position.set(winner.pos.x, getTerrainHeight(winner.pos.x, winner.pos.z) + 0.05, winner.pos.z);
          const s = 1.05 + Math.sin(this.elapsed * 4.8) * 0.08;
          this.proximityRing.scale.set(s, s, 1);
        } else {
          this.proximityRing.position.set(winner.data.x, getTerrainHeight(winner.data.x, winner.data.z) + 0.05, winner.data.z);
          const s = 1.65 + Math.sin(this.elapsed * 4.5) * 0.1;
          this.proximityRing.scale.set(s, s, 1);
        }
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
