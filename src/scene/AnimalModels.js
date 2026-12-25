import * as THREE from 'three';

const matCache = new Map();

function stdMat(color, roughness = 0.72, metalness = 0.05, emissive = 0x000000, emissiveIntensity = 0) {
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
  // Little white flower at base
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
    emissiveIntensity: 0.75,
    transparent: true,
    opacity: 0.72,
    roughness: 0.25
  });
  for (let i = 0; i < 4; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.11 * scale, 10, 10), bubbleMat);
    const angle = (i / 4) * Math.PI * 2;
    b.position.set(Math.cos(angle) * 0.42 * scale, 0.5 * scale + i * 0.16 * scale, Math.sin(angle) * 0.42 * scale);
    b.userData = { angle, speed: 1.6 + i * 0.35, offset: i * 1.1, radius: 0.42 * scale, baseY: 0.45 * scale };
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
  const bodyRig = new THREE.Group();
  root.add(bodyRig);

  const bodyMat = stdMat(palette.body, 0.78);
  const wingMat = stdMat(palette.wing, 0.8);
  const chestMat = stdMat(palette.chest, 0.75);
  const redMat = stdMat(0xd62828, 0.5);
  const beakMat = stdMat(0xf4a261, 0.55);
  const legMat = stdMat(0xe79e4f, 0.65);
  const eyeMat = stdMat(0x1b1b1b, 0.25);

  // Body (plump oval)
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 14), bodyMat);
  body.scale.set(0.95, 0.88, 1.25);
  body.position.set(0, 0.56, 0);
  bodyRig.add(body);

  // Breast tuft
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 12), chestMat);
  chest.position.set(0, 0.54, 0.27);
  bodyRig.add(chest);

  // Left & Right Wings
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

  // Tail fan feathers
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

  // Neck + Head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.76, 0.3);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.26, 12), chestMat);
  neck.position.set(0, 0.1, 0.02);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 12), bodyMat);
  head.position.set(0, 0.28, 0.08);
  // Comb (jengger)
  for (let i = 0; i < 3; i++) {
    const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.065 - i * 0.008, 8, 8), redMat);
    lobe.position.set(0, 0.48 - i * 0.015, 0.12 - i * 0.07);
    lobe.scale.set(0.6, 1.35, 0.9);
    headGroup.add(lobe);
  }
  // Wattle (pial)
  const wattle = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), redMat);
  wattle.position.set(0, 0.15, 0.22);
  wattle.scale.set(0.75, 1.25, 0.8);
  // Beak
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.18, 6), beakMat);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.25, 0.31);
  // Eyes
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), eyeMat);
  eyeL.position.set(-0.14, 0.32, 0.19);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.14;
  headGroup.add(neck, head, wattle, beak, eyeL, eyeR);
  bodyRig.add(headGroup);

  // Legs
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

  // Ground hitbox for easier tapping on mobile
  const hitMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.65, 0.65, 1.2, 8),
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
    baseColors: [palette.body, palette.chest, palette.body]
  };
  return root;
}

export function createCowModel(variant = 'perah') {
  const isBali = variant === 'bali';
  const baseColor = isBali ? 0x9c5a2d : 0xf4f2eb;
  const patchColor = isBali ? 0x5c3318 : 0x22252a;

  const root = new THREE.Group();
  const bodyRig = new THREE.Group();
  root.add(bodyRig);

  const bodyMat = stdMat(baseColor, 0.78);
  const patchMat = stdMat(patchColor, 0.8);
  const snoutMat = stdMat(isBali ? 0x3b2c26 : 0xe9b0a6, 0.62);
  const hornMat = stdMat(0xd9cdb8, 0.5);
  const hoofMat = stdMat(0x2b2623, 0.8);
  const eyeMat = stdMat(0x161616, 0.25);

  // Barrel torso
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.96, 1.98), bodyMat);
  body.position.set(0, 1.24, 0);
  bodyRig.add(body);

  // Rounded front/back shoulders for softer silhouette
  const chestRound = new THREE.Mesh(new THREE.SphereGeometry(0.56, 14, 12), bodyMat);
  chestRound.scale.set(1.0, 0.9, 0.75);
  chestRound.position.set(0, 1.22, 0.82);
  const rumpRound = chestRound.clone();
  rumpRound.position.z = -0.82;
  bodyRig.add(chestRound, rumpRound);

  // Patches (Sapi Perah spots or Sapi Bali white rear)
  if (!isBali) {
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.52, 0.65), patchMat);
    p1.position.set(0, 1.38, -0.3);
    const p2 = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.36, 0.45), patchMat);
    p2.position.set(0, 1.15, 0.58);
    const p3 = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.4, 0.45), patchMat);
    p3.position.set(0.32, 1.54, 0.25);
    bodyRig.add(p1, p2, p3);
  } else {
    const whiteRear = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.62, 0.32), stdMat(0xf4f0e8, 0.8));
    whiteRear.position.set(0, 1.2, -0.95);
    bodyRig.add(whiteRear);
  }

  // Udder
  const udder = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), stdMat(0xeeb4b0, 0.65));
  udder.position.set(0, 0.72, -0.45);
  bodyRig.add(udder);

  // Head & Neck
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.48, 0.95);
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.62, 0.58), bodyMat);
  neck.position.set(0, 0.08, 0.25);
  neck.rotation.x = -0.25;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.56, 0.68), isBali ? bodyMat : patchMat);
  head.position.set(0, 0.22, 0.66);
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.3, 0.28), snoutMat);
  snout.position.set(0, 0.08, 1.0);
  // Nostrils
  const nostL = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), eyeMat);
  nostL.position.set(-0.14, 0.1, 1.14);
  const nostR = nostL.clone();
  nostR.position.x = 0.14;
  // Eyes
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), eyeMat);
  eyeL.position.set(-0.3, 0.32, 0.78);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.3;
  // Ears
  const earL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.16), patchMat);
  earL.position.set(-0.38, 0.38, 0.56);
  earL.rotation.z = 0.28;
  const earR = earL.clone();
  earR.position.x = 0.38;
  earR.rotation.z = -0.28;
  // Short horns
  const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.28, 8), hornMat);
  hornL.position.set(-0.22, 0.58, 0.56);
  hornL.rotation.z = 0.42;
  hornL.rotation.x = 0.2;
  const hornR = hornL.clone();
  hornR.position.x = 0.22;
  hornR.rotation.z = -0.42;

  headGroup.add(neck, head, snout, nostL, nostR, eyeL, eyeR, earL, earR, hornL, hornR);
  bodyRig.add(headGroup);

  // Tail
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 1.48, -1.04);
  const tailStem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.032, 0.72, 6), bodyMat);
  tailStem.position.set(0, -0.34, -0.05);
  tailStem.rotation.x = 0.18;
  const tailTuft = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), patchMat);
  tailTuft.position.set(0, -0.7, -0.11);
  tailGroup.add(tailStem, tailTuft);
  bodyRig.add(tailGroup);

  // 4 Legs
  const legs = [];
  const legPositions = [
    [-0.36, 0.8, 0.64], [0.36, 0.8, 0.64],
    [-0.36, 0.8, -0.66], [0.36, 0.8, -0.66]
  ];
  legPositions.forEach(([x, y, z]) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(x, y, z);
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.64, 0.24), bodyMat);
    upper.position.y = -0.32;
    const hoof = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.18, 0.27), hoofMat);
    hoof.position.set(0, -0.71, 0.02);
    legPivot.add(upper, hoof);
    bodyRig.add(legPivot);
    legs.push(legPivot);
  });

  // Hitbox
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
    tintMeshes: [body, chestRound, rumpRound],
    baseColors: [baseColor, baseColor, baseColor]
  };
  return root;
}

export function createBuffaloModel(variant = 'lumpur') {
  const bodyColor = variant === 'gagah' ? 0x323942 : 0x434a54;
  const bellyColor = 0x525a66;
  const root = new THREE.Group();
  const bodyRig = new THREE.Group();
  root.add(bodyRig);

  const bodyMat = stdMat(bodyColor, 0.86);
  const bellyMat = stdMat(bellyColor, 0.88);
  const hornMat = stdMat(0x23201e, 0.52);
  const snoutMat = stdMat(0x2d2926, 0.65);
  const eyeMat = stdMat(0x111111, 0.25);

  // Massive muscular body
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.36, 1.08, 2.2), bodyMat);
  body.position.set(0, 1.24, 0);
  bodyRig.add(body);

  // Shoulder hump
  const hump = new THREE.Mesh(new THREE.SphereGeometry(0.68, 14, 12), bodyMat);
  hump.scale.set(1.02, 0.88, 0.92);
  hump.position.set(0, 1.42, 0.52);
  bodyRig.add(hump);

  const rump = new THREE.Mesh(new THREE.SphereGeometry(0.64, 14, 12), bellyMat);
  rump.scale.set(1.02, 0.86, 0.72);
  rump.position.set(0, 1.22, -0.88);
  bodyRig.add(rump);

  // Head & iconic crescent horns (tanduk kerbau melengkung)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.42, 1.06);
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.74, 0.56), bodyMat);
  neck.position.set(0, 0.04, 0.2);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.6, 0.78), bodyMat);
  head.position.set(0, 0.14, 0.64);
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.34, 0.32), snoutMat);
  snout.position.set(0, 0.0, 1.04);

  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), eyeMat);
  eyeL.position.set(-0.35, 0.24, 0.76);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.35;

  const earL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.2), bellyMat);
  earL.position.set(-0.46, 0.22, 0.48);
  earL.rotation.z = 0.18;
  const earR = earL.clone();
  earR.position.x = 0.46;
  earR.rotation.z = -0.18;

  // Curved crescent horns using torus arc
  const hornArcL = new THREE.Mesh(
    new THREE.TorusGeometry(0.46, 0.075, 8, 16, Math.PI * 0.78),
    hornMat
  );
  hornArcL.position.set(-0.48, 0.56, 0.48);
  hornArcL.rotation.set(0.35, -0.35, -0.45);
  const hornArcR = new THREE.Mesh(
    new THREE.TorusGeometry(0.46, 0.075, 8, 16, Math.PI * 0.78),
    hornMat
  );
  hornArcR.position.set(0.48, 0.56, 0.48);
  hornArcR.rotation.set(0.35, Math.PI + 0.35, 0.45);

  headGroup.add(neck, head, snout, eyeL, eyeR, earL, earR, hornArcL, hornArcR);
  bodyRig.add(headGroup);

  // Tail
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 1.44, -1.12);
  const tailStem = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.036, 0.78, 6), bodyMat);
  tailStem.position.set(0, -0.38, -0.06);
  tailStem.rotation.x = 0.16;
  const tailTuft = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), hornMat);
  tailTuft.position.set(0, -0.76, -0.12);
  tailGroup.add(tailStem, tailTuft);
  bodyRig.add(tailGroup);

  // Thick sturdy legs
  const legs = [];
  [
    [-0.44, 0.78, 0.72], [0.44, 0.78, 0.72],
    [-0.44, 0.78, -0.74], [0.44, 0.78, -0.74]
  ].forEach(([x, y, z]) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(x, y, z);
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.62, 0.3), bodyMat);
    upper.position.y = -0.31;
    const hoof = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.17, 0.34), hornMat);
    hoof.position.set(0, -0.7, 0.02);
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
    baseColors: [bodyColor, bodyColor, bellyColor]
  };
  return root;
}

export function createPeternakModel() {
  const root = new THREE.Group();
  const shirtMat = stdMat(0x2d6a4f, 0.75);
  const vestMat = stdMat(0xb07d48, 0.8);
  const pantsMat = stdMat(0x3a322c, 0.85);
  const skinMat = stdMat(0xd99b6c, 0.65);
  const hatMat = stdMat(0xe6be7e, 0.82);
  const bootMat = stdMat(0x231d19, 0.85);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.68, 0.34), shirtMat);
  torso.position.y = 1.12;
  const vest = new THREE.Mesh(new THREE.BoxGeometry(0.59, 0.44, 0.37), vestMat);
  vest.position.y = 1.04;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), skinMat);
  head.position.y = 1.72;
  // Caping (traditional Indonesian conical woven hat)
  const caping = new THREE.Mesh(new THREE.ConeGeometry(0.58, 0.32, 16), hatMat);
  caping.position.y = 1.98;
  const capingBand = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 6, 14), stdMat(0x8c5a2b, 0.8));
  capingBand.rotation.x = Math.PI / 2;
  capingBand.position.y = 1.88;

  const eyeMat = stdMat(0x161616, 0.2);
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), eyeMat);
  eyeL.position.set(-0.08, 1.74, 0.21);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.08;

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.37, 1.38, 0);
  const lArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.56, 0.16), shirtMat);
  lArmMesh.position.y = -0.24;
  const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), skinMat);
  lHand.position.y = -0.52;
  leftArm.add(lArmMesh, lHand);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.37, 1.38, 0);
  const rArmMesh = lArmMesh.clone();
  const rHand = lHand.clone();
  rightArm.add(rArmMesh, rHand);

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.15, 0.78, 0);
  const lLegMesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.62, 0.2), pantsMat);
  lLegMesh.position.y = -0.31;
  const lBoot = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.16, 0.28), bootMat);
  lBoot.position.set(0, -0.7, 0.04);
  leftLeg.add(lLegMesh, lBoot);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.15, 0.78, 0);
  rightLeg.add(lLegMesh.clone(), lBoot.clone());

  root.add(torso, vest, head, caping, capingBand, eyeL, eyeR, leftArm, rightArm, leftLeg, rightLeg);
  enableShadows(root);
  root.userData = { leftArm, rightArm, leftLeg, rightLeg, actionTimer: 0 };
  return root;
}

export function createAnimalModel(species, variant) {
  if (species === 'ayam') return createChickenModel(variant);
  if (species === 'sapi') return createCowModel(variant);
  return createBuffaloModel(variant);
}

export function updateAnimalAnimation(mesh, state, dt, elapsed) {
  const u = mesh.userData;
  if (!u || !u.bodyRig) return;

  const isDead = state.status === 'dead';
  const isPoisoned = state.status === 'poisoned';
  const isSick = state.status === 'sick' || state.health < 45;
  const isHungry = state.hunger < 35 || state.hydration < 35;

  // Reset memorial & aura visibility
  u.memorial.visible = isDead;
  u.poisonAura.visible = isPoisoned && !isDead;

  // Animate toxic bubbles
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

  // Color tint for poisoned / dead state (avoid mutating cached shared materials)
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
      base.lerp(new THREE.Color(0x7c7a74), 0.55);
      m.material.emissive.setHex(0x000000);
      m.material.emissiveIntensity = 0;
    } else if (isPoisoned) {
      base.lerp(new THREE.Color(0x74c69d), 0.35 + Math.sin(elapsed * 6) * 0.12);
      m.material.emissive.setHex(0x2d6a4f);
      m.material.emissiveIntensity = 0.28 + Math.sin(elapsed * 6) * 0.15;
    } else {
      m.material.emissive.setHex(0x000000);
      m.material.emissiveIntensity = 0;
    }
    m.material.color.copy(base);
  });

  if (isDead) {
    u.bodyRig.rotation.z = THREE.MathUtils.lerp(u.bodyRig.rotation.z, Math.PI / 2, Math.min(1, dt * 4));
    u.bodyRig.position.y = THREE.MathUtils.lerp(u.bodyRig.position.y, u.species === 'ayam' ? -0.18 : -0.45, Math.min(1, dt * 4));
    u.bodyRig.rotation.x = 0;
    return;
  }

  u.bodyRig.rotation.z = THREE.MathUtils.lerp(u.bodyRig.rotation.z, 0, Math.min(1, dt * 5));
  u.bodyRig.position.y = THREE.MathUtils.lerp(u.bodyRig.position.y, 0, Math.min(1, dt * 5));

  const moving = !!u.isMoving;
  const phase = elapsed * (moving ? (u.species === 'ayam' ? 11 : 6.2) : 2.1) + (u.animSeed || 0);

  if (isPoisoned) {
    u.bodyRig.rotation.z = Math.sin(elapsed * 5.2 + (u.animSeed || 0)) * 0.12;
    u.bodyRig.position.y = Math.sin(elapsed * 8) * 0.03;
    u.headGroup.rotation.x = 0.35 + Math.sin(elapsed * 4) * 0.1;
    u.headGroup.rotation.y = Math.sin(elapsed * 3.5) * 0.25;
  } else if (isSick) {
    u.bodyRig.position.x = Math.sin(elapsed * 22) * 0.02;
    u.headGroup.rotation.x = 0.28;
    u.headGroup.rotation.y = 0;
  } else {
    u.bodyRig.position.x = 0;
    if (u.species === 'ayam') {
      // Pecking / clucking bob
      const peck = !moving && Math.sin(elapsed * 1.6 + (u.animSeed || 0)) > 0.72;
      u.headGroup.rotation.x = peck ? 0.65 + Math.sin(elapsed * 16) * 0.2 : Math.sin(phase) * 0.08;
      u.headGroup.rotation.y = Math.sin(elapsed * 1.3 + (u.animSeed || 0)) * 0.28;
      const flap = (moving || Math.sin(elapsed * 0.9 + (u.animSeed || 0)) > 0.85) ? Math.abs(Math.sin(elapsed * 14)) * 0.45 : 0;
      u.leftWing.rotation.z = -flap;
      u.rightWing.rotation.z = flap;
    } else {
      u.headGroup.rotation.x = !moving && Math.sin(elapsed * 0.9 + (u.animSeed || 0)) > 0.55
        ? 0.36 + Math.sin(elapsed * 3) * 0.06
        : (isHungry ? 0.16 : 0.02) + Math.sin(phase * 0.6) * 0.05;
      u.headGroup.rotation.y = Math.sin(elapsed * 1.1 + (u.animSeed || 0)) * (isHungry ? 0.32 : 0.16);
    }
  }

  // Tail swish
  if (u.tailGroup) {
    u.tailGroup.rotation.z = Math.sin(elapsed * (isPoisoned ? 1.2 : 3.2) + (u.animSeed || 0)) * 0.24;
  }

  // Leg swing
  if (moving) {
    u.legs.forEach((leg, idx) => {
      const dir = idx % 2 === 0 ? 1 : -1;
      leg.rotation.x = Math.sin(phase) * 0.36 * dir;
    });
    if (u.species === 'ayam') {
      u.bodyRig.position.y += Math.abs(Math.sin(phase)) * 0.04;
    }
  } else {
    u.legs.forEach((leg) => {
      leg.rotation.x = THREE.MathUtils.lerp(leg.rotation.x, 0, Math.min(1, dt * 8));
    });
  }
}
