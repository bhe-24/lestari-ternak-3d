import * as THREE from 'three';
import { damp } from './AnimalModels.js';

export const DEFAULT_CHARACTER = {
  bodyType: 'a',
  skin: '#d99b6c',
  hairStyle: 'pendek',
  hairColor: '#2a1f1b',
  eyeStyle: 'bulat',
  shirt: 'rompi_peternak',
  pants: '#3a322c',
  shoes: '#231d19',
  hat: 'caping',
  accessory: 'syal'
};

export const CHARACTER_OPTIONS = {
  bodyType: [
    { id: 'a', label: 'Ramping' },
    { id: 'b', label: 'Tegap' }
  ],
  skin: [
    { id: '#f0c7a4', label: 'Cerah' },
    { id: '#d99b6c', label: 'Sawo Muda' },
    { id: '#b6784c', label: 'Sawo Matang' },
    { id: '#8a5533', label: 'Gelap' }
  ],
  hairStyle: [
    { id: 'pendek', label: 'Pendek' },
    { id: 'poni', label: 'Poni' },
    { id: 'sanggul', label: 'Sanggul' },
    { id: 'ikal', label: 'Ikal' }
  ],
  hairColor: [
    { id: '#2a1f1b', label: 'Hitam' },
    { id: '#5a3a29', label: 'Cokelat' },
    { id: '#8d5524', label: 'Kastanye' },
    { id: '#6c757d', label: 'Uban' }
  ],
  eyeStyle: [
    { id: 'bulat', label: 'Bulat' },
    { id: 'ramah', label: 'Ramah' }
  ],
  shirt: [
    { id: 'rompi_peternak', label: 'Rompi Peternak', main: 0x2d6a4f, vest: 0xb07d48 },
    { id: 'kemeja_desa', label: 'Kemeja Krem', main: 0xf1e8d2, vest: null },
    { id: 'kaos_tani', label: 'Kaos Terracotta', main: 0xc2593f, vest: null },
    { id: 'biru_langit', label: 'Kemeja Biru', main: 0x3f7ca6, vest: 0x2b4e68 }
  ],
  pants: [
    { id: '#3a322c', label: 'Cokelat' },
    { id: '#2b4162', label: 'Biru Tua' },
    { id: '#4f5d3e', label: 'Zaitun' }
  ],
  shoes: [
    { id: '#231d19', label: 'Bot Hitam' },
    { id: '#6f482b', label: 'Bot Cokelat' },
    { id: '#d9d0be', label: 'Kets Krem' }
  ],
  hat: [
    { id: 'caping', label: 'Caping' },
    { id: 'topi_rimba', label: 'Topi Rimba' },
    { id: 'tanpa_topi', label: 'Tanpa Topi' }
  ],
  accessory: [
    { id: 'syal', label: 'Syal Desa' },
    { id: 'tas_selempang', label: 'Tas Selempang' },
    { id: 'kacamata', label: 'Kacamata' },
    { id: 'tanpa', label: 'Tanpa Aksesori' }
  ]
};

function makeMat(color, roughness = 0.72, metalness = 0.04) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function enableShadows(obj) {
  obj.traverse((c) => {
    if (c.isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });
}

function makeContactShadow(radius) {
  const mat = new THREE.MeshBasicMaterial({
    color: 0x162418,
    transparent: true,
    opacity: 0.24,
    depthWrite: false
  });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(radius, 20), mat);
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.032;
  return disc;
}

export function createModularCharacter(initialConfig = DEFAULT_CHARACTER) {
  const root = new THREE.Group();
  const shadow = makeContactShadow(0.56);
  root.add(shadow);

  const bodyRig = new THREE.Group();
  root.add(bodyRig);

  // Base dynamic materials (swapped cleanly in-place without rebuilding character!)
  const skinMat = makeMat(0xd99b6c, 0.62);
  const shirtMat = makeMat(0x2d6a4f, 0.74);
  const vestMat = makeMat(0xb07d48, 0.78);
  const pantsMat = makeMat(0x3a322c, 0.84);
  const shoeMat = makeMat(0x231d19, 0.82);
  const hairMat = makeMat(0x2a1f1b, 0.86);
  const eyeMat = makeMat(0x181818, 0.2);

  // Torso & vest
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.34, 6, 12), shirtMat);
  torso.scale.set(1.15, 1.0, 0.78);
  torso.position.y = 1.12;
  const vest = new THREE.Mesh(new THREE.CylinderGeometry(0.265, 0.275, 0.44, 14), vestMat);
  vest.scale.set(1.12, 1.0, 0.82);
  vest.position.y = 1.06;

  // Head pivot
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.56, 0);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), skinMat);
  head.position.y = 0.16;

  // Ears
  const earGeo = new THREE.SphereGeometry(0.055, 8, 8);
  const earL = new THREE.Mesh(earGeo, skinMat);
  earL.position.set(-0.23, 0.15, 0);
  const earR = earL.clone();
  earR.position.x = 0.23;

  // Eyes (two variants toggled)
  const eyesRound = new THREE.Group();
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), eyeMat);
  eyeL.position.set(-0.085, 0.18, 0.21);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.085;
  eyesRound.add(eyeL, eyeR);

  const eyesFriendly = new THREE.Group();
  const fEyeGeo = new THREE.BoxGeometry(0.068, 0.022, 0.022);
  const fL = new THREE.Mesh(fEyeGeo, eyeMat);
  fL.position.set(-0.085, 0.18, 0.22);
  fL.rotation.z = 0.12;
  const fR = fL.clone();
  fR.position.x = 0.085;
  fR.rotation.z = -0.12;
  eyesFriendly.add(fL, fR);

  // Subtle smile & cheeks
  const blushMat = makeMat(0xe5989b, 0.8);
  const blushL = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), blushMat);
  blushL.scale.set(1.2, 0.65, 0.4);
  blushL.position.set(-0.14, 0.12, 0.2);
  const blushR = blushL.clone();
  blushR.position.x = 0.14;

  // Modular hair styles
  const hairShort = new THREE.Group();
  const hsCap = new THREE.Mesh(new THREE.SphereGeometry(0.248, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
  hsCap.position.y = 0.18;
  hairShort.add(hsCap);

  const hairBangs = new THREE.Group();
  hairBangs.add(hsCap.clone());
  const bang = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 0.12), hairMat);
  bang.position.set(0, 0.29, 0.17);
  hairBangs.add(bang);

  const hairBun = new THREE.Group();
  hairBun.add(hsCap.clone());
  const bun = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), hairMat);
  bun.position.set(0, 0.22, -0.24);
  hairBun.add(bun);

  const hairCurly = new THREE.Group();
  [
    [0, 0.34, 0, 0.15], [-0.14, 0.29, 0.04, 0.12], [0.14, 0.29, 0.04, 0.12],
    [-0.12, 0.28, -0.1, 0.12], [0.12, 0.28, -0.1, 0.12], [0, 0.28, -0.16, 0.13]
  ].forEach(([x, y, z, r]) => {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), hairMat);
    puff.position.set(x, y, z);
    hairCurly.add(puff);
  });

  // Modular hats
  const hatCaping = new THREE.Group();
  const capingCone = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.34, 18), makeMat(0xe8c484, 0.8));
  capingCone.position.y = 0.43;
  const capingBand = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.032, 6, 16), makeMat(0x8c5a2b, 0.8));
  capingBand.rotation.x = Math.PI / 2;
  capingBand.position.y = 0.32;
  hatCaping.add(capingCone, capingBand);

  const hatRimba = new THREE.Group();
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.045, 16), makeMat(0x4f6d4a, 0.85));
  brim.position.y = 0.33;
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.24, 0.22, 14), makeMat(0x5b7c55, 0.85));
  crown.position.y = 0.44;
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.025, 6, 14), makeMat(0xd9b36c, 0.8));
  strap.rotation.x = Math.PI / 2;
  strap.position.y = 0.37;
  hatRimba.add(brim, crown, strap);

  // Glasses accessory (attached to headGroup)
  const accGlasses = new THREE.Group();
  const glassMat = makeMat(0x2a2d34, 0.35, 0.5);
  const rimL = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 6, 12), glassMat);
  rimL.position.set(-0.085, 0.18, 0.235);
  const rimR = rimL.clone();
  rimR.position.x = 0.085;
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.014, 0.014), glassMat);
  bridge.position.set(0, 0.185, 0.238);
  accGlasses.add(rimL, rimR, bridge);

  headGroup.add(head, earL, earR, eyesRound, eyesFriendly, blushL, blushR, hairShort, hairBangs, hairBun, hairCurly, hatCaping, hatRimba, accGlasses);

  // Body accessories
  const accScarf = new THREE.Group();
  const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.055, 8, 16), makeMat(0xc97a16, 0.82));
  scarfRing.rotation.x = Math.PI / 2;
  scarfRing.position.set(0, 1.44, 0);
  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.32, 0.06), makeMat(0xc97a16, 0.82));
  scarfTail.position.set(0.12, 1.28, 0.22);
  scarfTail.rotation.z = -0.18;
  accScarf.add(scarfRing, scarfTail);

  const accBag = new THREE.Group();
  const bagStrap = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.032, 6, 18), makeMat(0x7c4d25, 0.85));
  bagStrap.position.set(0, 1.15, 0);
  bagStrap.rotation.set(0, 0.35, 0.65);
  const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.26, 0.14), makeMat(0x9a6432, 0.82));
  pouch.position.set(0.28, 0.88, -0.05);
  accBag.add(bagStrap, pouch);

  // Arms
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

  // Legs
  const makeLeg = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.15, 0.78, 0);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.4, 5, 10), pantsMat);
    leg.position.y = -0.28;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.28), shoeMat);
    boot.position.set(0, -0.68, 0.04);
    pivot.add(leg, boot);
    return pivot;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  bodyRig.add(torso, vest, headGroup, accScarf, accBag, leftArm, rightArm, leftLeg, rightLeg);
  enableShadows(bodyRig);

  root.userData = {
    bodyRig,
    shadow,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    vest,
    eyesRound,
    eyesFriendly,
    hairShort,
    hairBangs,
    hairBun,
    hairCurly,
    hatCaping,
    hatRimba,
    accScarf,
    accBag,
    accGlasses,
    mats: { skinMat, shirtMat, vestMat, pantsMat, shoeMat, hairMat },
    walkCycle: 0,
    squashY: 1
  };

  applyCharacterAppearance(root, initialConfig);
  return root;
}

export function applyCharacterAppearance(mesh, config = DEFAULT_CHARACTER) {
  const u = mesh?.userData;
  if (!u || !u.mats) return;
  const c = { ...DEFAULT_CHARACTER, ...config };

  u.mats.skinMat.color.set(c.skin);
  u.mats.hairMat.color.set(c.hairColor);
  u.mats.pantsMat.color.set(c.pants);
  u.mats.shoeMat.color.set(c.shoes);

  const shirtObj = CHARACTER_OPTIONS.shirt.find((s) => s.id === c.shirt) || CHARACTER_OPTIONS.shirt[0];
  u.mats.shirtMat.color.setHex(shirtObj.main);
  if (shirtObj.vest !== null) {
    u.vest.visible = true;
    u.mats.vestMat.color.setHex(shirtObj.vest);
  } else {
    u.vest.visible = false;
  }

  // Body build scale
  const sx = c.bodyType === 'b' ? 1.08 : 0.96;
  u.bodyRig.scale.set(sx, 1, sx * 0.98);

  // Eye style
  u.eyesRound.visible = c.eyeStyle === 'bulat';
  u.eyesFriendly.visible = c.eyeStyle === 'ramah';

  // Hair styles
  u.hairShort.visible = c.hairStyle === 'pendek';
  u.hairBangs.visible = c.hairStyle === 'poni';
  u.hairBun.visible = c.hairStyle === 'sanggul';
  u.hairCurly.visible = c.hairStyle === 'ikal';

  // Hats
  u.hatCaping.visible = c.hat === 'caping';
  u.hatRimba.visible = c.hat === 'topi_rimba';

  // Accessories
  u.accScarf.visible = c.accessory === 'syal';
  u.accBag.visible = c.accessory === 'tas_selempang';
  u.accGlasses.visible = c.accessory === 'kacamata';
}

export function updateCharacterAnimation(mesh, state, dt, elapsed) {
  const u = mesh?.userData;
  if (!u || !u.bodyRig) return;

  const { speedRatio = 0, running = false, airborne = false, jumpY = 0, action = 'none', justLanded = false } = state;
  const moving = speedRatio > 0.06;

  if (justLanded) u.squashY = 0.84;
  u.squashY = damp(u.squashY, 1, 11, dt);

  if (moving && !airborne) {
    u.walkCycle += dt * (running ? 13.5 : 4.5 + speedRatio * 6.8);
  }

  const stride = moving && !airborne ? (running ? 0.82 : 0.56) * speedRatio : 0;
  const legSwing = Math.sin(u.walkCycle) * stride;
  const bob = moving && !airborne
    ? Math.abs(Math.sin(u.walkCycle)) * (running ? 0.12 : 0.075) * speedRatio
    : Math.sin(elapsed * 2.2) * 0.015;
  const lean = airborne ? -0.1 : moving ? (running ? 0.2 : 0.085) * speedRatio : 0;

  let targetLL = legSwing;
  let targetRL = -legSwing;
  let targetLA = -legSwing * 0.9;
  let targetRA = legSwing * 0.9;
  let targetHeadX = moving ? -0.04 : Math.sin(elapsed * 1.4) * 0.03;

  if (airborne) {
    targetLL = -0.35;
    targetRL = 0.28;
    targetLA = -0.95;
    targetRA = -0.95;
  } else if (action === 'pet') {
    targetLA = -0.35;
    targetRA = -1.35 + Math.sin(elapsed * 10) * 0.28;
    targetHeadX = 0.16;
  } else if (action === 'feed') {
    targetLA = -0.85;
    targetRA = -1.05 + Math.sin(elapsed * 12) * 0.3;
    targetHeadX = 0.2;
  } else if (action === 'harvest') {
    targetLA = -0.95 + Math.sin(elapsed * 9) * 0.25;
    targetRA = -1.15 - Math.sin(elapsed * 9) * 0.25;
    targetHeadX = 0.22;
  } else if (action === 'greeting') {
    targetLA = -0.15;
    targetRA = -2.45 + Math.sin(elapsed * 12) * 0.26;
    targetHeadX = -0.06;
  }

  u.leftLeg.rotation.x = damp(u.leftLeg.rotation.x, targetLL, 12, dt);
  u.rightLeg.rotation.x = damp(u.rightLeg.rotation.x, targetRL, 12, dt);
  u.leftArm.rotation.x = damp(u.leftArm.rotation.x, targetLA, 12, dt);
  u.rightArm.rotation.x = damp(u.rightArm.rotation.x, targetRA, 12, dt);
  u.bodyRig.position.y = damp(u.bodyRig.position.y, jumpY + bob, 14, dt);
  u.bodyRig.rotation.x = damp(u.bodyRig.rotation.x, lean, 10, dt);
  u.headGroup.rotation.x = damp(u.headGroup.rotation.x, targetHeadX, 9, dt);

  // Squash/stretch subtly on landing & keep grounded shadow scaled with height
  const baseSx = u.bodyRig.scale.x;
  const invSq = 1 / Math.sqrt(u.squashY);
  u.bodyRig.scale.y = u.squashY;
  u.bodyRig.scale.x = damp(u.bodyRig.scale.x, Math.round(baseSx * 100) / 100, 12, dt) * (justLanded ? invSq : 1);
  if (u.shadow) {
    const shScale = Math.max(0.5, 1 - jumpY * 0.22);
    u.shadow.scale.setScalar(shScale);
    u.shadow.material.opacity = Math.max(0.08, 0.24 - jumpY * 0.06);
  }
}
