import * as THREE from 'three';

const matCache = new Map();

export function damp(current, target, lambda, dt) {
  return THREE.MathUtils.lerp(current, target, 1 - Math.exp(-lambda * dt));
}

export function dampAngle(current, target, lambda, dt) {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * (1 - Math.exp(-lambda * dt));
}

function stdMat(color, roughness = 0.72, metalness = 0.04, emissive = 0x000000, emissiveIntensity = 0) {
  const key = `${color}|${roughness}|${metalness}|${emissive}|${emissiveIntensity}`;
  if (matCache.has(key)) return matCache.get(key);
  const m = new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    emissive,
    emissiveIntensity
  });
  matCache.set(key, m);
  return m;
}

function enableShadows(obj) {
  obj.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

function makeContactShadow(radiusX, radiusZ = radiusX) {
  const mat = new THREE.MeshBasicMaterial({
    color: 0x162418,
    transparent: true,
    opacity: 0.22,
    depthWrite: false
  });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 20), mat);
  disc.rotation.x = -Math.PI / 2;
  disc.scale.set(radiusX, radiusZ, 1);
  disc.position.y = 0.032;
  return disc;
}

function makeMemorial() {
  const g = new THREE.Group();
  const postMat = stdMat(0x6d4c33, 0.9);
  const plaqueMat = stdMat(0xd9c7a7, 0.8);
  const vPost = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.9, 0.12), postMat);
  vPost.position.y = 0.45;
  const hPost = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.12), postMat);
  hPost.position.y = 0.68;
  const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 0.04), plaqueMat);
  plaque.position.set(0, 0.68, 0.08);
  g.add(vPost, hPost, plaque);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.22, 6), stdMat(0x2d6a4f, 0.8));
  stem.position.set(0.22, 0.11, 0.12);
  const flower = new THREE.Mesh(new THREE.DodecahedronGeometry(0.06, 0), stdMat(0xf8f9fa, 0.6));
  flower.position.set(0.22, 0.24, 0.12);
  g.add(stem, flower);
  g.visible = false;
  enableShadows(g);
  return g;
}

function makePoisonAura(scale = 1) {
  const aura = new THREE.Group();
  const bubbleMat = new THREE.MeshStandardMaterial({
    color: 0x52b788,
    emissive: 0x40c057,
    emissiveIntensity: 0.72,
    transparent: true,
    opacity: 0.7,
    roughness: 0.25
  });
  for (let i = 0; i < 4; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.11 * scale, 10, 10), bubbleMat);
    const angle = (i / 4) * Math.PI * 2;
    b.position.set(Math.cos(angle) * 0.42 * scale, 0.5 * scale + i * 0.16 * scale, Math.sin(angle) * 0.42 * scale);
    b.userData = { angle, speed: 1.5 + i * 0.3, offset: i * 1.1, radius: 0.42 * scale, baseY: 0.45 * scale };
    aura.add(b);
  }
  aura.visible = false;
  return aura;
}

export function createChickenModel(variant = 'merah') {
  const palette = {
    merah: { body: 0xb84a27, wing: 0x8f3317, tail: 0x264653, chest: 0xd46a3e },
    putih: { body: 0xf7f5ef, wing: 0xe6e0d2, tail: 0xd9d2c3, chest: 0xffffff },
    kuning: { body: 0xe9b44c, wing: 0xd19528, tail: 0x8f5b17, chest: 0xf3cc6f }
  }[variant] || { body: 0xb84a27, wing: 0x8f3317, tail: 0x264653, chest: 0xd46a3e };

  const root = new THREE.Group();
  root.add(makeContactShadow(0.46, 0.54));

  const bodyRig = new THREE.Group();
  root.add(bodyRig);

  const bodyMat = stdMat(palette.body, 0.76);
  const wingMat = stdMat(palette.wing, 0.78);
  const chestMat = stdMat(palette.chest, 0.74);
  const redMat = stdMat(0xd62828, 0.48);
  const beakMat = stdMat(0xf4a261, 0.52);
  const legMat = stdMat(0xe79e4f, 0.62);
  const eyeMat = stdMat(0x1b1b1b, 0.25);

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.38, 18, 16), bodyMat);
  body.scale.set(0.95, 0.88, 1.24);
  body.position.set(0, 0.56, 0);
  bodyRig.add(body);

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), chestMat);
  chest.position.set(0, 0.54, 0.27);
  bodyRig.add(chest);

  const makeWing = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.34, 0.6, 0.02);
    const main = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), wingMat);
    main.scale.set(0.38, 0.72, 1.2);
    main.position.set(side * 0.04, -0.05, -0.04);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.26, 8), stdMat(palette.tail, 0.8));
    tip.rotation.x = -Math.PI / 2 - 0.15;
    tip.position.set(side * 0.04, -0.08, -0.28);
    pivot.add(main, tip);
    return pivot;
  };
  const leftWing = makeWing(-1);
  const rightWing = makeWing(1);
  bodyRig.add(leftWing, rightWing);

  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.68, -0.4);
  for (let i = -2; i <= 2; i++) {
    const feather = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.38 - Math.abs(i) * 0.05, 0.14), stdMat(palette.tail, 0.75));
    feather.position.set(i * 0.06, 0.12, -0.08);
    feather.rotation.z = -i * 0.16;
    feather.rotation.x = -0.35;
    tailGroup.add(feather);
  }
  bodyRig.add(tailGroup);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.76, 0.3);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.26, 12), chestMat);
  neck.position.set(0, 0.1, 0.02);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 14), bodyMat);
  head.position.set(0, 0.28, 0.08);
  for (let i = 0; i < 3; i++) {
    const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.065 - i * 0.008, 10, 10), redMat);
    lobe.position.set(0, 0.48 - i * 0.015, 0.12 - i * 0.07);
    lobe.scale.set(0.6, 1.35, 0.9);
    headGroup.add(lobe);
  }
  const wattle = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), redMat);
  wattle.position.set(0, 0.15, 0.22);
  wattle.scale.set(0.75, 1.25, 0.8);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.18, 6), beakMat);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.25, 0.31);
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), eyeMat);
  eyeL.position.set(-0.14, 0.32, 0.19);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.14;
  headGroup.add(neck, head, wattle, beak, eyeL, eyeR);
  bodyRig.add(headGroup);

  const legs = [];
  [-0.14, 0.14].forEach((x) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(x, 0.32, 0.02);
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 0.3, 8), legMat);
    shin.position.y = -0.15;
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.04, 0.18), legMat);
    foot.position.set(0, -0.3, 0.04);
    legPivot.add(shin, foot);
    bodyRig.add(legPivot);
    legs.push(legPivot);
  });

  const hitMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.68, 1.3, 8),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitMesh.position.y = 0.6;
  root.add(hitMesh);

  const poisonAura = makePoisonAura(0.85);
  const memorial = makeMemorial();
  memorial.position.set(0.68, 0, 0);
  root.add(poisonAura, memorial);

  enableShadows(bodyRig);
  root.userData = {
    species: 'ayam',
    bodyRig,
    headGroup,
    leftWing,
    rightWing,
    tailGroup,
    legs,
    poisonAura,
    memorial,
    badgeHeight: 1.55,
    hitRadius: 0.72,
    tintMeshes: [body, chest, head],
    baseColors: [palette.body, palette.chest, palette.body],
    velX: 0,
    velZ: 0
  };
  return root;
}

export function createCowModel(variant = 'perah') {
  const isBali = variant === 'bali';
  const baseColor = isBali ? 0x9c5a2d : 0xf4f2eb;
  const patchColor = isBali ? 0x5c3318 : 0x22252a;

  const root = new THREE.Group();
  root.add(makeContactShadow(0.95, 1.35));

  const bodyRig = new THREE.Group();
  root.add(bodyRig);

  const bodyMat = stdMat(baseColor, 0.76);
  const patchMat = stdMat(patchColor, 0.78);
  const snoutMat = stdMat(isBali ? 0x3b2c26 : 0xe9b0a6, 0.6);
  const hornMat = stdMat(0xd9cdb8, 0.5);
  const hoofMat = stdMat(0x2b2623, 0.78);
  const eyeMat = stdMat(0x161616, 0.25);

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.54, 1.05, 8, 16), bodyMat);
  body.rotation.x = Math.PI / 2;
  body.scale.set(1.06, 0.96, 0.92);
  body.position.set(0, 1.24, 0);
  bodyRig.add(body);

  if (!isBali) {
    const p1 = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 10), patchMat);
    p1.scale.set(1.18, 0.62, 0.7);
    p1.position.set(0.02, 1.34, -0.32);
    const p2 = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), patchMat);
    p2.scale.set(1.22, 0.52, 0.62);
    p2.position.set(-0.04, 1.18, 0.48);
    bodyRig.add(p1, p2);
  } else {
    const whiteRear = new THREE.Mesh(new THREE.SphereGeometry(0.48, 12, 10), stdMat(0xf4f0e8, 0.78));
    whiteRear.scale.set(1.0, 0.7, 0.52);
    whiteRear.position.set(0, 1.2, -0.78);
    bodyRig.add(whiteRear);
  }

  const udder = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), stdMat(0xeeb4b0, 0.62));
  udder.position.set(0, 0.74, -0.45);
  bodyRig.add(udder);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.48, 0.92);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 0.62, 12), bodyMat);
  neck.rotation.x = Math.PI / 2 - 0.35;
  neck.position.set(0, 0.08, 0.22);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.54, 0.66), isBali ? bodyMat : patchMat);
  head.position.set(0, 0.22, 0.64);
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.28, 0.28), snoutMat);
  snout.position.set(0, 0.08, 0.98);
  const nostL = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), eyeMat);
  nostL.position.set(-0.14, 0.1, 1.12);
  const nostR = nostL.clone();
  nostR.position.x = 0.14;
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), eyeMat);
  eyeL.position.set(-0.29, 0.32, 0.76);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.29;
  const earL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.11, 0.16), patchMat);
  earL.position.set(-0.37, 0.38, 0.55);
  earL.rotation.z = 0.28;
  const earR = earL.clone();
  earR.position.x = 0.37;
  earR.rotation.z = -0.28;
  const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.28, 8), hornMat);
  hornL.position.set(-0.22, 0.58, 0.55);
  hornL.rotation.z = 0.42;
  hornL.rotation.x = 0.2;
  const hornR = hornL.clone();
  hornR.position.x = 0.22;
  hornR.rotation.z = -0.42;

  headGroup.add(neck, head, snout, nostL, nostR, eyeL, eyeR, earL, earR, hornL, hornR);
  bodyRig.add(headGroup);

  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 1.44, -0.98);
  const tailStem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.032, 0.72, 6), bodyMat);
  tailStem.position.set(0, -0.34, -0.05);
  tailStem.rotation.x = 0.18;
  const tailTuft = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), patchMat);
  tailTuft.position.set(0, -0.7, -0.11);
  tailGroup.add(tailStem, tailTuft);
  bodyRig.add(tailGroup);

  const legs = [];
  [
    [-0.36, 0.82, 0.6], [0.36, 0.82, 0.6],
    [-0.36, 0.82, -0.62], [0.36, 0.82, -0.62]
  ].forEach(([x, y, z]) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(x, y, z);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.64, 10), bodyMat);
    upper.position.y = -0.32;
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.12, 0.18, 10), hoofMat);
    hoof.position.set(0, -0.71, 0.01);
    legPivot.add(upper, hoof);
    bodyRig.add(legPivot);
    legs.push(legPivot);
  });

  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 2.1, 2.6),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitMesh.position.y = 1.05;
  root.add(hitMesh);

  const poisonAura = makePoisonAura(1.65);
  const memorial = makeMemorial();
  memorial.position.set(1.25, 0, 0.2);
  root.add(poisonAura, memorial);

  enableShadows(bodyRig);
  root.userData = {
    species: 'sapi',
    bodyRig,
    headGroup,
    tailGroup,
    legs,
    poisonAura,
    memorial,
    badgeHeight: 2.55,
    hitRadius: 1.45,
    tintMeshes: [body],
    baseColors: [baseColor],
    velX: 0,
    velZ: 0
  };
  return root;
}

export function createBuffaloModel(variant = 'lumpur') {
  const bodyColor = variant === 'gagah' ? 0x323942 : 0x434a54;
  const bellyColor = 0x525a66;
  const root = new THREE.Group();
  root.add(makeContactShadow(1.1, 1.5));

  const bodyRig = new THREE.Group();
  root.add(bodyRig);

  const bodyMat = stdMat(bodyColor, 0.84);
  const bellyMat = stdMat(bellyColor, 0.86);
  const hornMat = stdMat(0x23201e, 0.5);
  const snoutMat = stdMat(0x2d2926, 0.65);
  const eyeMat = stdMat(0x111111, 0.25);

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.62, 1.15, 8, 16), bodyMat);
  body.rotation.x = Math.PI / 2;
  body.scale.set(1.08, 0.96, 0.94);
  body.position.set(0, 1.24, 0);
  bodyRig.add(body);

  const hump = new THREE.Mesh(new THREE.SphereGeometry(0.62, 14, 12), bodyMat);
  hump.scale.set(1.02, 0.86, 0.92);
  hump.position.set(0, 1.44, 0.48);
  bodyRig.add(hump);

  const rump = new THREE.Mesh(new THREE.SphereGeometry(0.58, 14, 12), bellyMat);
  rump.scale.set(1.02, 0.82, 0.72);
  rump.position.set(0, 1.24, -0.82);
  bodyRig.add(rump);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.42, 1.02);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.46, 0.6, 12), bodyMat);
  neck.rotation.x = Math.PI / 2 - 0.2;
  neck.position.set(0, 0.04, 0.18);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.58, 0.76), bodyMat);
  head.position.set(0, 0.14, 0.62);
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.34, 0.32), snoutMat);
  snout.position.set(0, 0.0, 1.02);

  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), eyeMat);
  eyeL.position.set(-0.34, 0.24, 0.74);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.34;

  const earL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.2), bellyMat);
  earL.position.set(-0.45, 0.22, 0.48);
  earL.rotation.z = 0.18;
  const earR = earL.clone();
  earR.position.x = 0.45;
  earR.rotation.z = -0.18;

  const hornArcL = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.075, 8, 16, Math.PI * 0.78), hornMat);
  hornArcL.position.set(-0.48, 0.56, 0.48);
  hornArcL.rotation.set(0.35, -0.35, -0.45);
  const hornArcR = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.075, 8, 16, Math.PI * 0.78), hornMat);
  hornArcR.position.set(0.48, 0.56, 0.48);
  hornArcR.rotation.set(0.35, Math.PI + 0.35, 0.45);

  headGroup.add(neck, head, snout, eyeL, eyeR, earL, earR, hornArcL, hornArcR);
  bodyRig.add(headGroup);

  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 1.44, -1.06);
  const tailStem = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.036, 0.78, 6), bodyMat);
  tailStem.position.set(0, -0.38, -0.06);
  tailStem.rotation.x = 0.16;
  const tailTuft = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), hornMat);
  tailTuft.position.set(0, -0.76, -0.12);
  tailGroup.add(tailStem, tailTuft);
  bodyRig.add(tailGroup);

  const legs = [];
  [
    [-0.42, 0.8, 0.68], [0.42, 0.8, 0.68],
    [-0.42, 0.8, -0.7], [0.42, 0.8, -0.7]
  ].forEach(([x, y, z]) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(x, y, z);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.62, 10), bodyMat);
    upper.position.y = -0.31;
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.15, 0.17, 10), hornMat);
    hoof.position.set(0, -0.7, 0.01);
    legPivot.add(upper, hoof);
    bodyRig.add(legPivot);
    legs.push(legPivot);
  });

  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 2.2, 2.8),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitMesh.position.y = 1.1;
  root.add(hitMesh);

  const poisonAura = makePoisonAura(1.8);
  const memorial = makeMemorial();
  memorial.position.set(1.4, 0, 0.2);
  root.add(poisonAura, memorial);

  enableShadows(bodyRig);
  root.userData = {
    species: 'kerbau',
    bodyRig,
    headGroup,
    tailGroup,
    legs,
    poisonAura,
    memorial,
    badgeHeight: 2.65,
    hitRadius: 1.65,
    tintMeshes: [body, hump, rump],
    baseColors: [bodyColor, bodyColor, bellyColor],
    velX: 0,
    velZ: 0
  };
  return root;
}

export function createPeternakModel() {
  const root = new THREE.Group();
  root.add(makeContactShadow(0.55, 0.55));

  const bodyRig = new THREE.Group();
  root.add(bodyRig);

  const shirtMat = stdMat(0x2d6a4f, 0.72);
  const vestMat = stdMat(0xb07d48, 0.78);
  const pantsMat = stdMat(0x3a322c, 0.84);
  const skinMat = stdMat(0xd99b6c, 0.62);
  const hatMat = stdMat(0xe8c484, 0.8);
  const bootMat = stdMat(0x231d19, 0.84);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.34, 6, 12), shirtMat);
  torso.scale.set(1.15, 1.0, 0.78);
  torso.position.y = 1.12;
  const vest = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.27, 0.44, 12), vestMat);
  vest.scale.set(1.12, 1.0, 0.82);
  vest.position.y = 1.06;

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.56, 0);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), skinMat);
  head.position.y = 0.16;
  const caping = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.34, 18), hatMat);
  caping.position.y = 0.42;
  const capingBand = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.032, 6, 16), stdMat(0x8c5a2b, 0.8));
  capingBand.rotation.x = Math.PI / 2;
  capingBand.position.y = 0.31;
  const eyeMat = stdMat(0x161616, 0.2);
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), eyeMat);
  eyeL.position.set(-0.08, 0.18, 0.21);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.08;
  headGroup.add(head, caping, capingBand, eyeL, eyeR);

  const makeArm = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.36, 1.38, 0);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.36, 5, 10), shirtMat);
    arm.position.y = -0.22;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.082, 8, 8), skinMat);
    hand.position.y = -0.46;
    pivot.add(arm, hand);
    return pivot;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  const makeLeg = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.15, 0.78, 0);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.4, 5, 10), pantsMat);
    leg.position.y = -0.28;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.28), bootMat);
    boot.position.set(0, -0.68, 0.04);
    pivot.add(leg, boot);
    return pivot;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  bodyRig.add(torso, vest, headGroup, leftArm, rightArm, leftLeg, rightLeg);
  enableShadows(bodyRig);
  root.userData = { bodyRig, headGroup, leftArm, rightArm, leftLeg, rightLeg, walkCycle: 0 };
  return root;
}

export function createAnimalModel(species, variant) {
  if (species === 'ayam') return createChickenModel(variant);
  if (species === 'sapi') return createCowModel(variant);
  return createBuffaloModel(variant);
}

export function updatePeternakAnimation(mesh, speedRatio, isActing, dt, elapsed) {
  const u = mesh.userData;
  if (!u || !u.bodyRig) return;

  const moving = speedRatio > 0.06;
  if (moving) {
    u.walkCycle += dt * (4.5 + speedRatio * 7.0);
  }
  const swing = moving ? Math.sin(u.walkCycle) * 0.56 * speedRatio : 0;
  const targetBob = moving ? Math.abs(Math.sin(u.walkCycle)) * 0.075 * speedRatio : Math.sin(elapsed * 2.2) * 0.015;
  const targetLean = moving ? 0.09 * speedRatio : 0;

  u.leftLeg.rotation.x = damp(u.leftLeg.rotation.x, swing, 12, dt);
  u.rightLeg.rotation.x = damp(u.rightLeg.rotation.x, -swing, 12, dt);
  u.leftArm.rotation.x = damp(u.leftArm.rotation.x, isActing ? -0.45 : -swing * 0.85, 11, dt);
  u.rightArm.rotation.x = damp(
    u.rightArm.rotation.x,
    isActing ? -1.45 + Math.sin(elapsed * 11) * 0.35 : swing * 0.85,
    12,
    dt
  );
  u.bodyRig.position.y = damp(u.bodyRig.position.y, targetBob, 12, dt);
  u.bodyRig.rotation.x = damp(u.bodyRig.rotation.x, targetLean, 9, dt);
  u.headGroup.rotation.x = damp(u.headGroup.rotation.x, moving ? -0.05 : Math.sin(elapsed * 1.4) * 0.03, 8, dt);
}

export function updateAnimalAnimation(mesh, state, dt, elapsed) {
  const u = mesh.userData;
  if (!u || !u.bodyRig) return;

  const isDead = state.status === 'dead';
  const isPoisoned = state.status === 'poisoned';
  const isSick = state.status === 'sick' || state.health < 45;
  const isHungry = state.hunger < 35 || state.hydration < 35;

  u.memorial.visible = isDead;
  u.poisonAura.visible = isPoisoned && !isDead;

  if (u.poisonAura.visible) {
    u.poisonAura.children.forEach((b) => {
      const bd = b.userData;
      const t = (elapsed * bd.speed + bd.offset) % 2.4;
      b.position.y = bd.baseY + t * 0.65;
      b.position.x = Math.cos(bd.angle + elapsed * 0.9) * bd.radius;
      b.position.z = Math.sin(bd.angle + elapsed * 0.9) * bd.radius;
      const s = 0.6 + Math.sin(elapsed * 4 + bd.offset) * 0.25;
      b.scale.setScalar(s);
    });
  }

  if (!u.clonedTint) {
    u.clonedTint = true;
    u.tintMeshes = u.tintMeshes.map((m) => {
      m.material = m.material.clone();
      return m;
    });
  }
  u.tintMeshes.forEach((m, i) => {
    const base = new THREE.Color(u.baseColors[i]);
    if (isDead) {
      base.lerp(new THREE.Color(0x7c7a74), 0.52);
      m.material.emissive.setHex(0x000000);
      m.material.emissiveIntensity = 0;
    } else if (isPoisoned) {
      base.lerp(new THREE.Color(0x74c69d), 0.34 + Math.sin(elapsed * 5) * 0.1);
      m.material.emissive.setHex(0x2d6a4f);
      m.material.emissiveIntensity = 0.25 + Math.sin(elapsed * 5) * 0.12;
    } else {
      m.material.emissive.setHex(0x000000);
      m.material.emissiveIntensity = 0;
    }
    m.material.color.lerp(base, 1 - Math.exp(-6 * dt));
  });

  if (isDead) {
    u.bodyRig.rotation.z = damp(u.bodyRig.rotation.z, Math.PI / 2, 4.5, dt);
    u.bodyRig.position.y = damp(u.bodyRig.position.y, u.species === 'ayam' ? -0.18 : -0.42, 4.5, dt);
    u.bodyRig.rotation.x = damp(u.bodyRig.rotation.x, 0, 5, dt);
    return;
  }

  const speed = Math.hypot(u.velX || 0, u.velZ || 0);
  const maxSpd = u.species === 'ayam' ? 1.1 : 0.7;
  const speedRatio = Math.min(1, speed / maxSpd);
  const phase = elapsed * (u.species === 'ayam' ? 9.5 : 5.6) + (u.animSeed || 0);

  let targetRotZ = 0;
  let targetPosX = 0;
  let targetPosY = Math.sin(elapsed * 2.1 + (u.animSeed || 0)) * 0.015;
  let targetHeadX = 0;
  let targetHeadY = 0;

  if (isPoisoned) {
    targetRotZ = Math.sin(elapsed * 4.5 + (u.animSeed || 0)) * 0.1;
    targetPosY = Math.sin(elapsed * 6.5) * 0.025;
    targetHeadX = 0.32 + Math.sin(elapsed * 3.5) * 0.08;
    targetHeadY = Math.sin(elapsed * 3.0) * 0.22;
  } else if (isSick) {
    targetPosX = Math.sin(elapsed * 18) * 0.014;
    targetHeadX = 0.26;
  } else if (u.species === 'ayam') {
    const peck = speedRatio < 0.15 && Math.sin(elapsed * 1.3 + (u.animSeed || 0)) > 0.72;
    targetHeadX = peck ? 0.58 + Math.sin(elapsed * 12) * 0.14 : Math.sin(phase * 0.3) * 0.07;
    targetHeadY = Math.sin(elapsed * 1.1 + (u.animSeed || 0)) * 0.24;
    const flap = (speedRatio > 0.3 || Math.sin(elapsed * 0.8 + (u.animSeed || 0)) > 0.86) ? Math.abs(Math.sin(elapsed * 11)) * 0.38 : 0;
    u.leftWing.rotation.z = damp(u.leftWing.rotation.z, -flap, 10, dt);
    u.rightWing.rotation.z = damp(u.rightWing.rotation.z, flap, 10, dt);
    targetPosY += Math.abs(Math.sin(phase)) * 0.035 * speedRatio;
  } else {
    targetHeadX = speedRatio < 0.15 && Math.sin(elapsed * 0.85 + (u.animSeed || 0)) > 0.52
      ? 0.32 + Math.sin(elapsed * 2.5) * 0.05
      : (isHungry ? 0.16 : 0.02) + Math.sin(elapsed * 1.4 + (u.animSeed || 0)) * 0.04;
    targetHeadY = Math.sin(elapsed * 0.9 + (u.animSeed || 0)) * (isHungry ? 0.28 : 0.14);
  }

  u.bodyRig.rotation.z = damp(u.bodyRig.rotation.z, targetRotZ, 7, dt);
  u.bodyRig.position.x = damp(u.bodyRig.position.x, targetPosX, 9, dt);
  u.bodyRig.position.y = damp(u.bodyRig.position.y, targetPosY, 9, dt);
  u.headGroup.rotation.x = damp(u.headGroup.rotation.x, targetHeadX, 6.5, dt);
  u.headGroup.rotation.y = damp(u.headGroup.rotation.y, targetHeadY, 6, dt);

  if (u.tailGroup) {
    u.tailGroup.rotation.z = damp(u.tailGroup.rotation.z, Math.sin(elapsed * (isPoisoned ? 1.1 : 3.0) + (u.animSeed || 0)) * 0.22, 8, dt);
  }

  u.legs.forEach((leg, idx) => {
    const dir = idx % 2 === 0 ? 1 : -1;
    const legTarget = Math.sin(phase) * 0.34 * speedRatio * dir;
    leg.rotation.x = damp(leg.rotation.x, legTarget, 10, dt);
  });
}
