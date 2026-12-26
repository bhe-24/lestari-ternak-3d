import * as THREE from 'three';
import { damp } from './AnimalModels.js';

export const DEFAULT_CHARACTER = {
  bodyType: 'a',
  skin: '#d99b6c',
  faceShape: 'bulat',
  hairStyle: 'pendek',
  hairColor: '#2a1f1b',
  eyeStyle: 'bulat',
  expression: 'senang',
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
  faceShape: [
    { id: 'bulat', label: 'Bulat' },
    { id: 'tirus', label: 'Tirus' }
  ],
  expression: [
    { id: 'senang', label: '😊 Senang' },
    { id: 'netral', label: '🙂 Tenang' },
    { id: 'semangat', label: '😄 Semangat' },
    { id: 'fokus', label: '😤 Fokus' },
    { id: 'kaget', label: '😮 Kaget' },
    { id: 'cemas', label: '😟 Cemas' }
  ],
  hairStyle: [
    { id: 'pendek', label: 'Pendek' },
    { id: 'poni', label: 'Poni' },
    { id: 'panjang', label: 'Panjang' },
    { id: 'kuncir', label: 'Kuncir' },
    { id: 'sanggul', label: 'Sanggul' },
    { id: 'ikal', label: 'Ikal' },
    { id: 'jambul', label: 'Jambul' },
    { id: 'hijab', label: 'Kerudung' }
  ],
  hairColor: [
    { id: '#2a1f1b', label: 'Hitam' },
    { id: '#5a3a29', label: 'Cokelat' },
    { id: '#8d5524', label: 'Kastanye' },
    { id: '#c99846', label: 'Pirang' },
    { id: '#6b2737', label: 'Marun' },
    { id: '#6c757d', label: 'Uban' }
  ],
  eyeStyle: [
    { id: 'bulat', label: 'Bulat' },
    { id: 'ramah', label: 'Ramah' }
  ],
  shirt: [
    { id: 'rompi_peternak', label: 'Rompi', main: 0x2d6a4f, vest: 0xb07d48 },
    { id: 'kemeja_desa', label: 'Krem', main: 0xf1e8d2, vest: null },
    { id: 'kaos_tani', label: 'Terracotta', main: 0xc2593f, vest: null },
    { id: 'biru_langit', label: 'Biru', main: 0x3f7ca6, vest: 0x2b4e68 },
    { id: 'kebaya_hijau', label: 'Kebaya', main: 0x3b8c66, vest: 0xd9a05b },
    { id: 'batik_nusantara', label: 'Batik', main: 0x7f4f24, vest: 0xd4a373 }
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
    { id: 'topi_rimba', label: 'Rimba' },
    { id: 'topi_koboi', label: 'Koboi' },
    { id: 'bando_bunga', label: 'Bando Bunga' },
    { id: 'tanpa_topi', label: 'Tanpa Topi' }
  ],
  accessory: [
    { id: 'syal', label: 'Syal Desa' },
    { id: 'tas_selempang', label: 'Tas Selempang' },
    { id: 'kacamata', label: 'Kacamata' },
    { id: 'celemek', label: 'Celemek' },
    { id: 'tanpa', label: 'Tanpa' }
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

  // Base dynamic materials (swapped cleanly in-place without rebuilding character)
  const skinMat = makeMat(0xd99b6c, 0.62);
  const shirtMat = makeMat(0x2d6a4f, 0.74);
  const vestMat = makeMat(0xb07d48, 0.78);
  const pantsMat = makeMat(0x3a322c, 0.84);
  const shoeMat = makeMat(0x231d19, 0.82);
  const hairMat = makeMat(0x2a1f1b, 0.86);
  const eyeMat = makeMat(0x181818, 0.2);
  const lipMat = makeMat(0x8d4548, 0.6);
  const mouthDarkMat = makeMat(0x521d24, 0.65);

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
  eyeL.position.set(-0.085, 0.18, 0.212);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.085;
  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const shL = new THREE.Mesh(new THREE.SphereGeometry(0.01, 6, 6), shineMat);
  shL.position.set(-0.075, 0.192, 0.236);
  const shR = shL.clone();
  shR.position.x = 0.095;
  eyesRound.add(eyeL, eyeR, shL, shR);

  const eyesFriendly = new THREE.Group();
  const fEyeGeo = new THREE.BoxGeometry(0.068, 0.022, 0.022);
  const fL = new THREE.Mesh(fEyeGeo, eyeMat);
  fL.position.set(-0.085, 0.18, 0.222);
  fL.rotation.z = 0.12;
  const fR = fL.clone();
  fR.position.x = 0.085;
  fR.rotation.z = -0.12;
  eyesFriendly.add(fL, fR);

  // Eyelids for blinking & sleepy mood
  const lidGeo = new THREE.BoxGeometry(0.078, 0.07, 0.03);
  const eyelidL = new THREE.Mesh(lidGeo, skinMat);
  eyelidL.position.set(-0.085, 0.185, 0.226);
  eyelidL.scale.y = 0.02;
  const eyelidR = eyelidL.clone();
  eyelidR.position.x = 0.085;

  // Dynamic 3D eyebrows
  const browGeo = new THREE.BoxGeometry(0.078, 0.02, 0.022);
  const browL = new THREE.Mesh(browGeo, hairMat);
  browL.position.set(-0.085, 0.235, 0.216);
  const browR = browL.clone();
  browR.position.x = 0.085;

  // Cheeks (blush grows softly on happy/excited expressions)
  const blushMat = makeMat(0xe5989b, 0.8);
  const blushL = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), blushMat);
  blushL.scale.set(1.2, 0.65, 0.4);
  blushL.position.set(-0.14, 0.12, 0.205);
  const blushR = blushL.clone();
  blushR.position.x = 0.14;

  // 5 Dynamic 3D Mouth Variants
  const mouthNeutral = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.015, 0.018), lipMat);
  mouthNeutral.position.set(0, 0.098, 0.22);

  const mouthHappy = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.01, 6, 12, Math.PI), lipMat);
  mouthHappy.position.set(0, 0.118, 0.218);
  mouthHappy.rotation.z = Math.PI;

  const mouthOpen = new THREE.Group();
  const openArc = new THREE.Mesh(new THREE.CircleGeometry(0.042, 10, Math.PI, Math.PI), mouthDarkMat);
  openArc.position.set(0, 0.112, 0.224);
  const openBorder = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.008, 6, 10, Math.PI), lipMat);
  openBorder.position.set(0, 0.112, 0.225);
  openBorder.rotation.z = Math.PI;
  mouthOpen.add(openArc, openBorder);

  const mouthSurprised = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.009, 6, 12), mouthDarkMat);
  mouthSurprised.position.set(0, 0.096, 0.224);

  const mouthWorried = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.009, 6, 12, Math.PI), lipMat);
  mouthWorried.position.set(0, 0.072, 0.218);

  // 8 Modular Hair Styles
  const hsCapGeo = new THREE.SphereGeometry(0.248, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58);
  const makeCap = () => {
    const m = new THREE.Mesh(hsCapGeo, hairMat);
    m.position.y = 0.18;
    return m;
  };

  const hairShort = new THREE.Group();
  hairShort.add(makeCap());

  const hairBangs = new THREE.Group();
  hairBangs.add(makeCap());
  const bang = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.095, 0.12), hairMat);
  bang.position.set(0, 0.29, 0.175);
  hairBangs.add(bang);

  const hairLong = new THREE.Group();
  hairLong.add(makeCap());
  const backHair = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 0.2), hairMat);
  backHair.position.set(0, 0.04, -0.17);
  const sideL = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.28, 4, 8), hairMat);
  sideL.position.set(-0.21, 0.04, 0.02);
  const sideR = sideL.clone();
  sideR.position.x = 0.21;
  hairLong.add(backHair, sideL, sideR);

  const hairPonytail = new THREE.Group();
  hairPonytail.add(makeCap());
  const tie = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.02, 6, 10), makeMat(0xc97a16, 0.65));
  tie.position.set(0, 0.27, -0.22);
  const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.28, 6, 10), hairMat);
  tail.position.set(0, 0.14, -0.32);
  tail.rotation.x = 0.45;
  hairPonytail.add(tie, tail);

  const hairBun = new THREE.Group();
  hairBun.add(makeCap());
  const bun = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 10), hairMat);
  bun.position.set(0, 0.23, -0.24);
  hairBun.add(bun);

  const hairCurly = new THREE.Group();
  [
    [0, 0.34, 0, 0.155], [-0.14, 0.29, 0.04, 0.125], [0.14, 0.29, 0.04, 0.125],
    [-0.12, 0.28, -0.1, 0.125], [0.12, 0.28, -0.1, 0.125], [0, 0.28, -0.16, 0.135]
  ].forEach(([x, y, z, r]) => {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), hairMat);
    puff.position.set(x, y, z);
    hairCurly.add(puff);
  });

  const hairQuiff = new THREE.Group();
  hairQuiff.add(makeCap());
  const quiff = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.18, 6, 8), hairMat);
  quiff.position.set(0, 0.36, 0.13);
  quiff.rotation.z = Math.PI / 2;
  quiff.rotation.x = -0.35;
  hairQuiff.add(quiff);

  const hairHijab = new THREE.Group();
  const hWrap = new THREE.Mesh(new THREE.SphereGeometry(0.258, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
  hWrap.position.set(0, 0.19, -0.055);
  hWrap.rotation.x = -0.18;
  const hBack = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.28, 0.28, 12), hairMat);
  hBack.position.set(0, 0.0, -0.095);
  const hNeck = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.048, 6, 14), hairMat);
  hNeck.rotation.x = Math.PI / 2;
  hNeck.position.set(0, -0.055, -0.015);
  hairHijab.add(hWrap, hBack, hNeck);

  // Modular Hats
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

  const hatCowboy = new THREE.Group();
  const cBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 0.04, 16), makeMat(0x6f4324, 0.84));
  cBrim.scale.set(1.12, 1, 0.92);
  cBrim.position.y = 0.34;
  const cCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.23, 0.26, 12), makeMat(0x7c4b28, 0.84));
  cCrown.position.y = 0.47;
  const cBand = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.022, 6, 14), makeMat(0xe6b84c, 0.65));
  cBand.rotation.x = Math.PI / 2;
  cBand.position.y = 0.38;
  hatCowboy.add(cBrim, cCrown, cBand);

  const hatFlowerBand = new THREE.Group();
  const bandRing = new THREE.Mesh(new THREE.TorusGeometry(0.248, 0.02, 6, 16), makeMat(0x3a8d52, 0.78));
  bandRing.rotation.x = Math.PI / 2;
  bandRing.position.set(0, 0.3, 0);
  hatFlowerBand.add(bandRing);
  [[-0.14, 0xffd166], [0, 0xef476f], [0.14, 0xffffff]].forEach(([fx, fcol]) => {
    const fl = new THREE.Mesh(new THREE.DodecahedronGeometry(0.055, 0), makeMat(fcol, 0.55));
    fl.position.set(fx, 0.32, 0.2);
    hatFlowerBand.add(fl);
  });

  // Glasses accessory (attached to headGroup)
  const accGlasses = new THREE.Group();
  const glassMat = makeMat(0x2a2d34, 0.35, 0.5);
  const rimL = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 6, 12), glassMat);
  rimL.position.set(-0.085, 0.18, 0.238);
  const rimR = rimL.clone();
  rimR.position.x = 0.085;
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.014, 0.014), glassMat);
  bridge.position.set(0, 0.185, 0.24);
  accGlasses.add(rimL, rimR, bridge);

  headGroup.add(
    head, earL, earR,
    eyesRound, eyesFriendly, eyelidL, eyelidR,
    browL, browR, blushL, blushR,
    mouthNeutral, mouthHappy, mouthOpen, mouthSurprised, mouthWorried,
    hairShort, hairBangs, hairLong, hairPonytail, hairBun, hairCurly, hairQuiff, hairHijab,
    hatCaping, hatRimba, hatCowboy, hatFlowerBand,
    accGlasses
  );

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

  const accApron = new THREE.Group();
  const apronMat = makeMat(0xf4efe1, 0.88);
  const apronBody = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.06), apronMat);
  apronBody.position.set(0, 0.92, 0.215);
  const apronPocket = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.04), makeMat(0xd4a373, 0.85));
  apronPocket.position.set(0, 0.82, 0.245);
  accApron.add(apronBody, apronPocket);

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

  bodyRig.add(torso, vest, headGroup, accScarf, accBag, accApron, leftArm, rightArm, leftLeg, rightLeg);
  enableShadows(bodyRig);

  root.userData = {
    bodyRig,
    shadow,
    headGroup,
    head,
    earL,
    earR,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    vest,
    eyesRound,
    eyesFriendly,
    eyelidL,
    eyelidR,
    browL,
    browR,
    blushL,
    blushR,
    mouthNeutral,
    mouthHappy,
    mouthOpen,
    mouthSurprised,
    mouthWorried,
    hairShort,
    hairBangs,
    hairLong,
    hairPonytail,
    hairBun,
    hairCurly,
    hairQuiff,
    hairHijab,
    hatCaping,
    hatRimba,
    hatCowboy,
    hatFlowerBand,
    accScarf,
    accBag,
    accApron,
    accGlasses,
    mats: { skinMat, shirtMat, vestMat, pantsMat, shoeMat, hairMat },
    baseSx: 0.96,
    defaultExpression: 'senang',
    walkCycle: 0,
    squashY: 1,
    curCrouch: 0,
    blinkTimer: 2.5 + Math.random() * 2.5,
    blinkDur: 0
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
  u.baseSx = sx;
  u.bodyRig.scale.set(sx, 1, sx * 0.98);

  // Face shape
  if (u.head) {
    if (c.faceShape === 'tirus') u.head.scale.set(0.92, 1.05, 0.96);
    else u.head.scale.set(1.0, 1.0, 0.98);
  }

  // Eye style & default expression
  u.eyesRound.visible = c.eyeStyle === 'bulat';
  u.eyesFriendly.visible = c.eyeStyle === 'ramah';
  u.defaultExpression = c.expression || 'senang';

  // 8 Hair styles
  const isHijab = c.hairStyle === 'hijab';
  u.hairShort.visible = c.hairStyle === 'pendek';
  u.hairBangs.visible = c.hairStyle === 'poni';
  u.hairLong.visible = c.hairStyle === 'panjang';
  u.hairPonytail.visible = c.hairStyle === 'kuncir';
  u.hairBun.visible = c.hairStyle === 'sanggul';
  u.hairCurly.visible = c.hairStyle === 'ikal';
  u.hairQuiff.visible = c.hairStyle === 'jambul';
  u.hairHijab.visible = isHijab;
  if (u.earL && u.earR) {
    u.earL.visible = !isHijab;
    u.earR.visible = !isHijab;
  }

  // Hats
  u.hatCaping.visible = c.hat === 'caping';
  u.hatRimba.visible = c.hat === 'topi_rimba';
  u.hatCowboy.visible = c.hat === 'topi_koboi';
  u.hatFlowerBand.visible = c.hat === 'bando_bunga';

  // Accessories
  u.accScarf.visible = c.accessory === 'syal';
  u.accBag.visible = c.accessory === 'tas_selempang';
  u.accApron.visible = c.accessory === 'celemek';
  u.accGlasses.visible = c.accessory === 'kacamata';
}

export function updateCharacterAnimation(mesh, state, dt, elapsed) {
  const u = mesh?.userData;
  if (!u || !u.bodyRig) return;

  const {
    speedRatio = 0,
    running = false,
    crouching = false,
    slope = 0,
    airborne = false,
    jumpY = 0,
    action = 'none',
    justLanded = false,
    expression = null,
    swimming = false,
    sitting = false,
    sleeping = false,
    speaking = false
  } = state;

  const moving = speedRatio > 0.06;

  if (justLanded) u.squashY = 0.84;
  u.squashY = damp(u.squashY, 1, 11, dt);

  // Smooth crouch transition (manual toggle or crouch-farming actions)
  const wantCrouch = !swimming && !sitting && !sleeping && (crouching || action === 'crouch' || action === 'farm' || action === 'tend') && !airborne ? 1 : 0;
  u.curCrouch = damp(u.curCrouch || 0, wantCrouch, 10, dt);
  const cAmt = u.curCrouch;

  // Dynamic facial expression switching, lip-sync & blinking
  const expr = sleeping ? 'mengantuk' : (expression || u.defaultExpression || 'senang');
  if (u.mouthNeutral) {
    const lipPulse = speaking ? Math.sin(elapsed * 18.0) > -0.1 : false;
    if (speaking && lipPulse) {
      u.mouthNeutral.visible = false;
      u.mouthHappy.visible = false;
      u.mouthOpen.visible = true;
      u.mouthSurprised.visible = false;
      u.mouthWorried.visible = false;
      const sy = 0.72 + Math.abs(Math.sin(elapsed * 16.0)) * 0.45;
      u.mouthOpen.scale.set(0.95, sy, 1);
    } else {
      u.mouthOpen.scale.set(1, 1, 1);
      u.mouthNeutral.visible = expr === 'netral' || expr === 'fokus' || expr === 'mengantuk';
      u.mouthHappy.visible = expr === 'senang';
      u.mouthOpen.visible = expr === 'semangat';
      u.mouthSurprised.visible = expr === 'kaget';
      u.mouthWorried.visible = expr === 'cemas';
    }
  }

  let browY = 0.236;
  let browTilt = 0;
  let blushScale = 1.0;
  if (expr === 'semangat') { browY = 0.25; browTilt = -0.14; blushScale = 1.3; }
  else if (expr === 'senang') { browY = 0.242; browTilt = -0.06; blushScale = 1.15; }
  else if (expr === 'fokus') { browY = 0.22; browTilt = 0.28; blushScale = 0.85; }
  else if (expr === 'kaget') { browY = 0.262; browTilt = -0.05; blushScale = 1.05; }
  else if (expr === 'cemas') { browY = 0.244; browTilt = -0.3; blushScale = 0.65; }
  else if (expr === 'mengantuk') { browY = 0.226; browTilt = -0.1; blushScale = 0.8; }

  if (u.browL && u.browR) {
    u.browL.position.y = damp(u.browL.position.y, browY, 10, dt);
    u.browR.position.y = damp(u.browR.position.y, browY, 10, dt);
    u.browL.rotation.z = damp(u.browL.rotation.z, -browTilt, 10, dt);
    u.browR.rotation.z = damp(u.browR.rotation.z, browTilt, 10, dt);
  }
  if (u.blushL && u.blushR) {
    u.blushL.scale.x = damp(u.blushL.scale.x, 1.2 * blushScale, 8, dt);
    u.blushR.scale.x = damp(u.blushR.scale.x, 1.2 * blushScale, 8, dt);
  }

  u.blinkTimer -= dt;
  if (u.blinkTimer <= 0) {
    u.blinkDur = 0.14;
    u.blinkTimer = 2.8 + Math.random() * 2.6;
  }
  if (u.blinkDur > 0) u.blinkDur -= dt;
  const lidTarget = sleeping ? 1.0 : u.blinkDur > 0 ? 1.0 : expr === 'mengantuk' ? 0.56 : 0.02;
  if (u.eyelidL && u.eyelidR) {
    u.eyelidL.scale.y = damp(u.eyelidL.scale.y, lidTarget, 22, dt);
    u.eyelidR.scale.y = damp(u.eyelidR.scale.y, lidTarget, 22, dt);
  }

  // Locomotion cycle
  const isSit = (sitting || action === 'sit') && !moving && !airborne && !swimming && !sleeping;
  if (moving && !airborne) {
    const tempo = swimming ? 6.8 : running ? 13.5 : cAmt > 0.4 ? 6.2 : 4.5 + speedRatio * 6.8;
    u.walkCycle += dt * tempo;
  }

  const slopeBoost = moving && slope > 0.05 ? 1.15 : 1.0;
  const stride = moving && !airborne ? (running ? 0.82 : cAmt > 0.4 ? 0.42 : 0.56) * speedRatio * slopeBoost : 0;
  const legSwing = Math.sin(u.walkCycle) * stride;
  const bob = sleeping
    ? Math.sin(elapsed * 1.4) * 0.015
    : swimming
      ? Math.sin(elapsed * 3.8) * 0.06
      : isSit
        ? Math.sin(elapsed * 1.6) * 0.01
        : moving && !airborne
          ? Math.abs(Math.sin(u.walkCycle)) * (running ? 0.12 : cAmt > 0.4 ? 0.045 : 0.075) * speedRatio
          : Math.sin(elapsed * 2.2) * 0.015;

  const slopeLean = moving && !airborne && slope > 0.04 ? Math.min(0.24, slope * 0.55) : 0;
  let lean = airborne ? -0.1 : moving ? (running ? 0.2 : 0.085) * speedRatio + slopeLean : 0;
  lean += cAmt * 0.44;

  let targetLL = legSwing;
  let targetRL = -legSwing;
  let targetLA = -legSwing * 0.9;
  let targetRA = legSwing * 0.9;
  let targetHeadX = moving ? -0.04 : Math.sin(elapsed * 1.4) * 0.03;
  let bodyDrop = -0.27 * cAmt;

  if (sleeping) {
    bodyDrop = -0.46;
    lean = -1.48;
    targetLL = 0.06;
    targetRL = -0.04;
    targetLA = -0.22;
    targetRA = -0.18;
    targetHeadX = 0.08;
  } else if (swimming) {
    const stroke = elapsed * 5.2;
    bodyDrop = -0.35;
    lean = moving ? 0.85 : 0.35;
    targetLA = -1.85 + Math.sin(stroke) * 0.95;
    targetRA = -1.85 + Math.sin(stroke + Math.PI) * 0.95;
    targetLL = Math.sin(stroke * 1.6) * 0.45;
    targetRL = Math.sin(stroke * 1.6 + Math.PI) * 0.45;
    targetHeadX = -0.42;
  } else if (cAmt > 0.05 && !moving && !isSit) {
    targetLL = 0.42 * cAmt;
    targetRL = -0.24 * cAmt;
    targetLA = -0.35 * cAmt;
    targetRA = -0.35 * cAmt;
  } else if (cAmt > 0.05 && moving) {
    targetLA = -0.25 * cAmt - legSwing * 0.5;
    targetRA = -0.25 * cAmt + legSwing * 0.5;
  }

  if (airborne && !swimming && !sleeping) {
    targetLL = -0.35;
    targetRL = 0.28;
    targetLA = -0.95;
    targetRA = -0.95;
  } else if (isSit) {
    bodyDrop = -0.34;
    lean = 0.04;
    targetLL = -1.25;
    targetRL = -1.25;
    targetLA = -0.35;
    targetRA = -0.35;
    targetHeadX = 0.04;
  } else if (action === 'pet') {
    targetLA = -0.35;
    targetRA = -1.35 + Math.sin(elapsed * 10) * 0.28;
    targetHeadX = 0.16;
  } else if (action === 'feed') {
    targetLA = -0.85;
    targetRA = -1.05 + Math.sin(elapsed * 12) * 0.3;
    targetHeadX = 0.2;
  } else if (action === 'harvest' || action === 'farm' || action === 'tend') {
    targetLA = -0.95 + Math.sin(elapsed * 9) * 0.25;
    targetRA = -1.15 - Math.sin(elapsed * 9) * 0.25;
    targetHeadX = 0.22;
  } else if (action === 'work') {
    targetLA = -0.7 + Math.sin(elapsed * 4.5) * 0.22;
    targetRA = -0.9 - Math.sin(elapsed * 4.5) * 0.26;
    targetHeadX = 0.15;
  } else if (action === 'fish') {
    targetLA = -0.85;
    targetRA = -0.92 + Math.sin(elapsed * 1.4) * 0.05;
    targetHeadX = 0.12;
  } else if (action === 'play') {
    bodyDrop += Math.abs(Math.sin(elapsed * 5.2)) * 0.14;
    targetLA = -1.9 + Math.sin(elapsed * 6.5) * 0.45;
    targetRA = -1.9 - Math.sin(elapsed * 6.5) * 0.45;
    targetHeadX = -0.05;
  } else if (action === 'greeting') {
    targetLA = -0.15;
    targetRA = -2.45 + Math.sin(elapsed * 12) * 0.26;
    targetHeadX = -0.06;
  }

  // Lift face naturally when crouching so eyes look forward
  targetHeadX -= cAmt * 0.36;

  u.leftLeg.rotation.x = damp(u.leftLeg.rotation.x, targetLL, 12, dt);
  u.rightLeg.rotation.x = damp(u.rightLeg.rotation.x, targetRL, 12, dt);
  u.leftArm.rotation.x = damp(u.leftArm.rotation.x, targetLA, 12, dt);
  u.rightArm.rotation.x = damp(u.rightArm.rotation.x, targetRA, 12, dt);
  u.bodyRig.position.y = damp(u.bodyRig.position.y, jumpY + bob + bodyDrop, 14, dt);
  u.bodyRig.rotation.x = damp(u.bodyRig.rotation.x, lean, 10, dt);
  u.headGroup.rotation.x = damp(u.headGroup.rotation.x, targetHeadX, 9, dt);

  // Squash/stretch subtly on landing using fixed baseSx (prevents scale drift)
  const baseSx = u.baseSx || 0.96;
  const invSq = 1 / Math.sqrt(u.squashY);
  u.bodyRig.scale.y = u.squashY;
  u.bodyRig.scale.x = damp(u.bodyRig.scale.x, baseSx * (justLanded ? invSq : 1), 12, dt);
  if (u.shadow) {
    const shScale = Math.max(0.5, 1 - jumpY * 0.22 + cAmt * 0.08);
    u.shadow.scale.setScalar(shScale);
    u.shadow.material.opacity = Math.max(0.08, 0.24 - jumpY * 0.06);
  }
}
