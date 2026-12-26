import * as THREE from 'three';

// Sistem Sungai Panjang Mengalir & Fisika Air — Lestari Ternak 3D (Fase 7)
// Sungai berliku >115m dari Danau Biru (33,-29) melewati jembatan utama, jembatan selatan,
// hingga bermuara di tenggara (44,56).

const RIVER_WAYPOINTS = [
  new THREE.Vector3(33.0, 0, -29.0),
  new THREE.Vector3(24.0, 0, -20.5),
  new THREE.Vector3(16.2, 0, -13.5),
  new THREE.Vector3(13.8, 0, -5.5),
  new THREE.Vector3(13.8, 0, -0.8),  // Jembatan Utama
  new THREE.Vector3(14.3, 0, 5.8),
  new THREE.Vector3(15.6, 0, 12.2),
  new THREE.Vector3(17.2, 0, 18.0),  // Jembatan Selatan
  new THREE.Vector3(20.6, 0, 25.8),
  new THREE.Vector3(26.5, 0, 35.5),
  new THREE.Vector3(34.5, 0, 45.5),
  new THREE.Vector3(44.0, 0, 56.0)
];

const riverCurve = new THREE.CatmullRomCurve3(RIVER_WAYPOINTS, false, 'centripetal', 0.45);
const SAMPLE_COUNT = 130;
export const RIVER_SAMPLES = [];
export const RIVER_LENGTH = riverCurve.getLength();

for (let i = 0; i <= SAMPLE_COUNT; i++) {
  const t = i / SAMPLE_COUNT;
  const pt = riverCurve.getPoint(t);
  const tan = riverCurve.getTangent(t).normalize();
  const halfW = 1.95 + Math.sin(t * Math.PI * 3.0) * 0.25 + (t > 0.72 ? (t - 0.72) * 2.4 : 0);
  RIVER_SAMPLES.push({
    t,
    x: pt.x,
    z: pt.z,
    tx: tan.x,
    tz: tan.z,
    nx: -tan.z,
    nz: tan.x,
    halfW
  });
}

export const RIVER_BRIDGES = [
  { id: 'bridge_main', x: 13.8, z: -0.8, halfLen: 2.85, halfWid: 1.55, rotY: 0, deckY: 0.34 },
  { id: 'bridge_south', x: 17.2, z: 18.0, halfLen: 3.15, halfWid: 1.55, rotY: 0.26, deckY: 0.34 }
];

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(0.0001, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function getNearestRiverPoint(x, z) {
  let best = RIVER_SAMPLES[0];
  let bestD2 = Infinity;
  for (let i = 0; i < RIVER_SAMPLES.length; i++) {
    const s = RIVER_SAMPLES[i];
    const dx = x - s.x;
    const dz = z - s.z;
    const d2 = dx * dx + dz * dz;
    if (d2 < bestD2) {
      bestD2 = d2;
      best = s;
    }
  }
  const dist = Math.sqrt(bestD2);
  return { sample: best, dist };
}

export function getBridgeAt(x, z) {
  for (const b of RIVER_BRIDGES) {
    const dx = x - b.x;
    const dz = z - b.z;
    const cs = Math.cos(-b.rotY);
    const sn = Math.sin(-b.rotY);
    const lx = dx * cs - dz * sn;
    const lz = dx * sn + dz * cs;
    if (Math.abs(lx) <= b.halfLen && Math.abs(lz) <= b.halfWid) {
      const arch = Math.max(0, 1 - Math.abs(lx) / b.halfLen) * 0.16;
      return { bridge: b, deckY: 0.24 + arch };
    }
  }
  return null;
}

// Memahat cekungan dasar sungai dan Danau Biru agar air memiliki kedalaman nyata
export function getWaterCarveOffset(x, z) {
  let carve = 0;

  // Basin Danau Biru (34, -30)
  const dLake = Math.hypot(x - 34, z + 30);
  if (dLake < 9.2) {
    const k = 1 - smoothstep(4.2, 9.2, dLake);
    carve = Math.min(carve, -1.05 * k);
  }

  // Jangan memahat area kandang utama / lahan tanam / lumbung
  if (x > -17 && x < 11.4 && z > -12.5 && z < 15.5) {
    return carve;
  }

  // Cekungan Sungai Panjang
  if (x > 9 && x < 50 && z > -34 && z < 60) {
    const { sample, dist } = getNearestRiverPoint(x, z);
    const bankEdge = sample.halfW + 1.35;
    if (dist < bankEdge) {
      const k = 1 - smoothstep(sample.halfW * 0.35, bankEdge, dist);
      carve = Math.min(carve, -0.78 * k);
    }
  }

  return carve;
}

export function getWaterInfo(x, z) {
  // 1. Cek jembatan dulu — pemain di atas jembatan tidak terkena air
  const br = getBridgeAt(x, z);
  if (br) {
    return {
      inWater: false,
      onBridge: true,
      bridgeY: br.deckY,
      deckY: br.deckY,
      waterY: 0.04,
      kind: null,
      body: null,
      depth: 0,
      flowX: 0,
      flowZ: 0,
      bankX: x,
      bankZ: z,
      distToWater: 0.8
    };
  }

  // 2. Dermaga Danau Biru (di sisi barat daya danau)
  const onLakePier = x >= 25.6 && x <= 30.8 && z >= -26.4 && z <= -23.0;
  // Dermaga Kota Pelabuhan
  const onHarborPier = x >= 41.2 && x <= 53.0 && Math.abs(z) <= 2.3;

  // 3. Cek Danau Biru (34, -30)
  const dlx = x - 34;
  const dlz = z + 30;
  const dLake = Math.hypot(dlx, dlz);
  if (dLake < 7.8 && !onLakePier) {
    const depth = 0.25 + (1 - smoothstep(0, 7.8, dLake)) * 1.15;
    const len = Math.max(0.01, dLake);
    const ux = dLake < 0.05 ? 0 : dlx / len;
    const uz = dLake < 0.05 ? 1 : dlz / len;
    // Arus berputar lembut di dalam danau
    const swirlX = -uz * 0.38;
    const swirlZ = ux * 0.38;
    return {
      inWater: true,
      onBridge: false,
      bridgeY: 0,
      deckY: 0,
      waterY: 0.04,
      kind: 'lake',
      body: 'lake',
      depth,
      flowX: swirlX,
      flowZ: swirlZ,
      bankX: 34 + ux * 9.0,
      bankZ: -30 + uz * 9.0,
      distToWater: 0
    };
  }

  // 4. Cek Laut Kota Pelabuhan (x > 47.2)
  if (x > 47.2 && Math.abs(z) < 28 && !onHarborPier) {
    const depth = 0.35 + Math.min(1.2, (x - 47.2) * 0.22);
    return {
      inWater: true,
      onBridge: false,
      bridgeY: 0,
      deckY: 0,
      waterY: 0.04,
      kind: 'ocean',
      body: 'ocean',
      depth,
      flowX: -0.35,
      flowZ: Math.sin(z * 0.15) * 0.25,
      bankX: 44.8,
      bankZ: z,
      distToWater: 0
    };
  }

  // 5. Cek Sungai Panjang Mengalir
  const { sample, dist } = getNearestRiverPoint(x, z);
  if (dist < sample.halfW) {
    const centerRatio = 1 - Math.min(1, dist / sample.halfW);
    const depth = 0.24 + centerRatio * 0.82;
    const curSpeed = 1.65 + centerRatio * 0.85;
    const dx = x - sample.x;
    const dz = z - sample.z;
    const side = (dx * sample.nx + dz * sample.nz) >= 0 ? 1 : -1;
    const bankDist = sample.halfW + 1.55;
    return {
      inWater: true,
      onBridge: false,
      bridgeY: 0,
      deckY: 0,
      waterY: 0.04,
      kind: 'river',
      body: 'river',
      depth,
      flowX: sample.tx * curSpeed,
      flowZ: sample.tz * curSpeed,
      bankX: sample.x + sample.nx * side * bankDist,
      bankZ: sample.z + sample.nz * side * bankDist,
      distToWater: 0
    };
  }

  return {
    inWater: false,
    onBridge: false,
    bridgeY: 0,
    deckY: 0,
    waterY: 0.04,
    kind: null,
    body: null,
    depth: 0,
    flowX: 0,
    flowZ: 0,
    bankX: x,
    bankZ: z,
    distToWater: Math.min(dist - sample.halfW, Math.max(0, dLake - 7.8))
  };
}

export function isNearWater(x, z, margin = 1.4) {
  const w = getWaterInfo(x, z);
  if (w.inWater) return true;
  return w.distToWater < margin;
}

function createFlowingWaterTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  // Gradasi dasar air jernih pirus-biru tropis
  const grad = ctx.createLinearGradient(0, 0, size, 0);
  grad.addColorStop(0.0, '#5ec4d4');
  grad.addColorStop(0.18, '#2d93b5');
  grad.addColorStop(0.5, '#1e7ba1');
  grad.addColorStop(0.82, '#2d93b5');
  grad.addColorStop(1.0, '#5ec4d4');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Garis arus memanjang agar arah aliran terlihat sangat jelas
  let seed = 77;
  const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  for (let i = 0; i < 42; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 2 + rand() * 5;
    const h = 28 + rand() * 72;
    ctx.fillStyle = rand() > 0.35 ? 'rgba(220, 248, 255, 0.32)' : 'rgba(130, 224, 245, 0.28)';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, w / 2);
    ctx.fill();
    // Wrap vertically for seamless repeat
    if (y + h > size) {
      ctx.beginPath();
      ctx.roundRect(x, y - size, w, h, w / 2);
      ctx.fill();
    }
  }

  // Buih lembut di tepi kiri & kanan
  for (let i = 0; i < 24; i++) {
    const y = rand() * size;
    const r = 4 + rand() * 7;
    ctx.fillStyle = 'rgba(240, 252, 255, 0.42)';
    ctx.beginPath();
    ctx.arc(8 + rand() * 14, y, r, 0, Math.PI * 2);
    ctx.arc(size - 8 - rand() * 14, (y + 50) % size, r * 0.9, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 16);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildRibbonGeometry(extraWidth, yOffset, withUv = true) {
  const n = RIVER_SAMPLES.length;
  const positions = new Float32Array(n * 2 * 3);
  const uvs = new Float32Array(n * 2 * 2);
  const indices = [];

  for (let i = 0; i < n; i++) {
    const s = RIVER_SAMPLES[i];
    const hw = s.halfW + extraWidth;
    const lx = s.x - s.nx * hw;
    const lz = s.z - s.nz * hw;
    const rx = s.x + s.nx * hw;
    const rz = s.z + s.nz * hw;
    const vIdx = i * 2;
    positions[vIdx * 3] = lx;
    positions[vIdx * 3 + 1] = yOffset;
    positions[vIdx * 3 + 2] = lz;
    positions[(vIdx + 1) * 3] = rx;
    positions[(vIdx + 1) * 3 + 1] = yOffset;
    positions[(vIdx + 1) * 3 + 2] = rz;
    if (withUv) {
      uvs[vIdx * 2] = 0;
      uvs[vIdx * 2 + 1] = s.t;
      uvs[(vIdx + 1) * 2] = 1;
      uvs[(vIdx + 1) * 2 + 1] = s.t;
    }
    if (i < n - 1) {
      const a = vIdx;
      const b = vIdx + 1;
      const c = vIdx + 2;
      const d = vIdx + 3;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  if (withUv) geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildArchedBridge(b) {
  const bridge = new THREE.Group();
  bridge.position.set(b.x, 0, b.z);
  bridge.rotation.y = b.rotY;
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.86 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0x6a3f1c, roughness: 0.9 });
  const count = 11;
  const span = b.halfLen * 2;

  for (let i = 0; i < count; i++) {
    const f = i / (count - 1) - 0.5;
    const lx = f * span;
    const archY = 0.24 + (1 - Math.abs(f * 2)) * 0.16;
    const plank = new THREE.Mesh(new THREE.BoxGeometry(span / count - 0.04, 0.12, b.halfWid * 1.95), woodMat);
    plank.position.set(lx, archY, 0);
    plank.castShadow = true;
    plank.receiveShadow = true;
    bridge.add(plank);
  }
  [-b.halfWid + 0.12, b.halfWid - 0.12].forEach((zs) => {
    [-b.halfLen + 0.2, 0, b.halfLen - 0.2].forEach((xp) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.98, 0.16), railMat);
      post.position.set(xp, 0.66, zs);
      post.castShadow = true;
      bridge.add(post);
    });
    const rail = new THREE.Mesh(new THREE.BoxGeometry(span - 0.2, 0.1, 0.14), railMat);
    rail.position.set(0, 1.06, zs);
    rail.castShadow = true;
    bridge.add(rail);
  });
  return bridge;
}

export function buildLongRiverSystem(parent) {
  const group = new THREE.Group();

  // 1. Dasar sungai berbatu & tepian pasir
  const bedMat = new THREE.MeshStandardMaterial({ color: 0x6b5b47, roughness: 0.98 });
  const bedMesh = new THREE.Mesh(buildRibbonGeometry(0.6, -0.58, false), bedMat);
  bedMesh.receiveShadow = true;
  group.add(bedMesh);

  const bankMat = new THREE.MeshStandardMaterial({ color: 0xc2a878, roughness: 0.94 });
  const bankMesh = new THREE.Mesh(buildRibbonGeometry(0.85, -0.04, false), bankMat);
  bankMesh.receiveShadow = true;
  group.add(bankMesh);

  // 2. Permukaan air sungai mengalir dengan CanvasTexture berulang
  const waterTex = createFlowingWaterTexture();
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: waterTex,
    roughness: 0.16,
    metalness: 0.18,
    transparent: true,
    opacity: 0.86,
    side: THREE.DoubleSide
  });
  const waterMesh = new THREE.Mesh(buildRibbonGeometry(0.12, 0.055, true), waterMat);
  waterMesh.receiveShadow = true;
  group.add(waterMesh);

  // 3. Buih/riakan putih bergerak mengikuti arah kurva sungai
  const foamStrips = [];
  const foamMat = new THREE.MeshBasicMaterial({ color: 0xf0fcff, transparent: true, opacity: 0.55 });
  const foamGeo = new THREE.BoxGeometry(0.18, 0.02, 0.92);
  for (let i = 0; i < 30; i++) {
    const m = new THREE.Mesh(foamGeo, foamMat);
    const lane = ((i % 3) - 1) * 0.58;
    const speed = 0.022 + (i % 4) * 0.004;
    const t = i / 30;
    m.userData = { t, lane, speed };
    group.add(m);
    foamStrips.push(m);
  }

  // 4. Batu kali & alang-alang tepian sungai
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x868c8d, roughness: 0.9 });
  const reedMat = new THREE.MeshStandardMaterial({ color: 0x4b7f3c, roughness: 0.88 });
  const rockGeo = new THREE.DodecahedronGeometry(0.32, 0);
  const reedGeo = new THREE.ConeGeometry(0.08, 0.72, 5);
  for (let i = 4; i < RIVER_SAMPLES.length - 4; i += 6) {
    const s = RIVER_SAMPLES[i];
    const side = i % 12 === 0 ? 1 : -1;
    // Hindari jembatan
    if (getBridgeAt(s.x, s.z)) continue;
    const rx = s.x + s.nx * side * (s.halfW + 0.55);
    const rz = s.z + s.nz * side * (s.halfW + 0.55);
    const rock = new THREE.Mesh(rockGeo, rockMat);
    rock.position.set(rx, 0.05, rz);
    rock.scale.set(0.8 + (i % 3) * 0.35, 0.55, 0.9 + (i % 2) * 0.3);
    rock.castShadow = true;
    rock.receiveShadow = true;
    group.add(rock);

    const reed = new THREE.Mesh(reedGeo, reedMat);
    reed.position.set(rx + s.tx * 0.45, 0.32, rz + s.tz * 0.45);
    reed.castShadow = true;
    group.add(reed);
  }

  // 5. Dua jembatan lengkung kayu (utama + selatan)
  RIVER_BRIDGES.forEach((b) => group.add(buildArchedBridge(b)));

  parent.add(group);
  return { group, waterMesh, waterTex, foamStrips, waterMat };
}

export function animateLongRiver(riverSys, dt) {
  if (!riverSys) return;
  // Scroll tekstur searah hilir (t: 0 -> 1)
  riverSys.waterTex.offset.y -= dt * 0.48;
  riverSys.waterTex.offset.x = Math.sin(performance.now() * 0.0012) * 0.03;

  for (let i = 0; i < riverSys.foamStrips.length; i++) {
    const m = riverSys.foamStrips[i];
    const u = m.userData;
    u.t = (u.t + u.speed * dt) % 1;
    const idx = Math.min(RIVER_SAMPLES.length - 1, Math.floor(u.t * RIVER_SAMPLES.length));
    const s = RIVER_SAMPLES[idx];
    m.position.set(s.x + s.nx * u.lane, 0.075, s.z + s.nz * u.lane);
    m.rotation.y = Math.atan2(s.tx, s.tz);
  }
}
