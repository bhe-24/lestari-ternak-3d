import * as THREE from 'three';

// Katalog Tema Desain, 13 Bangunan/Dekorasi Eksterior, & 12 Furnitur Interior 3D
// Gaya stylized 3D hangat terinspirasi desa pertanian modern Nusantara (Fase 7).

export const DESIGN_THEMES = [
  {
    id: 'country_house',
    name: 'Country House',
    icon: '🏡',
    desc: 'Kayu hangat & genteng terakota khas pedesaan asri.',
    style: { wallColor: '#f3ead8', floorStyle: 'wood_warm', roofColor: '#b5543c', doorColor: '#6f451f', windowStyle: 'warm', rugColor: '#c97a16', lampWarmth: 'warm' }
  },
  {
    id: 'rustic',
    name: 'Rustic',
    icon: '🪵',
    desc: 'Kayu gelap kokoh, batu alami, & suasana kabin tenang.',
    style: { wallColor: '#c7a278', floorStyle: 'wood_dark', roofColor: '#6b4226', doorColor: '#4a2f1a', windowStyle: 'amber', rugColor: '#8d3b2e', lampWarmth: 'warm' }
  },
  {
    id: 'modern',
    name: 'Modern',
    icon: '🏢',
    desc: 'Dinding putih bersih, atap slate gelap, & lantai terang.',
    style: { wallColor: '#eef2f5', floorStyle: 'tile_slate', roofColor: '#37474f', doorColor: '#2b4162', windowStyle: 'cool', rugColor: '#2a7f9e', lampWarmth: 'neutral' }
  },
  {
    id: 'minimalist',
    name: 'Minimalist',
    icon: '🌿',
    desc: 'Nuansa krem lembut, kayu pucat, & ruang rapi lapang.',
    style: { wallColor: '#f7f5f0', floorStyle: 'wood_pale', roofColor: '#8c8378', doorColor: '#a68a64', windowStyle: 'cool', rugColor: '#7a9e7e', lampWarmth: 'neutral' }
  },
  {
    id: 'cozy_cottage',
    name: 'Cozy Cottage',
    icon: '🌸',
    desc: 'Pastel lembut, atap plum hangat, & aksen taman ceria.',
    style: { wallColor: '#f7e6dc', floorStyle: 'wood_warm', roofColor: '#9e5a63', doorColor: '#5c8374', windowStyle: 'warm', rugColor: '#d98a82', lampWarmth: 'warm' }
  }
];

export const WALL_COLORS = [
  { id: '#f3ead8', label: 'Krem' },
  { id: '#eef2f5', label: 'Putih Salju' },
  { id: '#f7e6dc', label: 'Peach Lembut' },
  { id: '#d8e6d5', label: 'Hijau Sage' },
  { id: '#d8e4f0', label: 'Biru Langit' },
  { id: '#c7a278', label: 'Kayu Hangat' }
];

export const ROOF_COLORS = [
  { id: '#b5543c', label: 'Terakota' },
  { id: '#6b4226', label: 'Kayu Gelap' },
  { id: '#37474f', label: 'Slate Abu' },
  { id: '#8c8378', label: 'Jerami Kalem' },
  { id: '#9e5a63', label: 'Merah Marun' },
  { id: '#2d6a4f', label: 'Hijau Hutan' }
];

export const FLOOR_STYLES = [
  { id: 'wood_warm', label: 'Kayu Hangat', color: '#a8764c' },
  { id: 'wood_dark', label: 'Kayu Gelap', color: '#6f4a2e' },
  { id: 'wood_pale', label: 'Kayu Terang', color: '#cfb38e' },
  { id: 'tile_slate', label: 'Keramik Abu', color: '#9aa5ab' },
  { id: 'tile_cream', label: 'Keramik Krem', color: '#dfd5c3' }
];

export const DOOR_COLORS = [
  { id: '#6f451f', label: 'Cokelat Tua' },
  { id: '#4a2f1a', label: 'Eboni' },
  { id: '#2b4162', label: 'Biru Tua' },
  { id: '#5c8374', label: 'Hijau Mint' },
  { id: '#a68a64', label: 'Oak' }
];

export const WINDOW_STYLES = [
  { id: 'warm', label: 'Kuning Hangat', color: '#ffe599', emissive: '#ffbe4f' },
  { id: 'amber', label: 'Oranye Senja', color: '#ffd08a', emissive: '#f59e0b' },
  { id: 'cool', label: 'Putih Sejuk', color: '#d8f3ff', emissive: '#9be7ff' }
];

export const RUG_COLORS = [
  { id: '#c97a16', label: 'Emas' },
  { id: '#8d3b2e', label: 'Merah Bata' },
  { id: '#2a7f9e', label: 'Biru Laut' },
  { id: '#7a9e7e', label: 'Hijau Daun' },
  { id: '#d98a82', label: 'Mawar' }
];

export const BUILDING_CATALOG = [
  { id: 'rumah_utama', name: 'Rumah Utama', category: 'rumah', icon: '🏠', cost: 180, w: 5.4, d: 4.8, radius: 3.1, enterable: true, desc: 'Rumah 5 ruangan yang bisa dimasuki: Tamu, Tidur, Dapur, Mandi, & Penyimpanan.' },
  { id: 'kandang_ayam', name: 'Kandang Ayam', category: 'kandang', icon: '🐓', cost: 75, w: 3.2, d: 2.8, radius: 2.0, desc: 'Kandang unggas beratap jerami hangat dengan kotak sarang telur.' },
  { id: 'kandang_sapi', name: 'Kandang Sapi', category: 'kandang', icon: '🐄', cost: 110, w: 4.6, d: 3.6, radius: 2.6, desc: 'Kandang sapi kayu terbuka dengan palung rumput & atap teduh.' },
  { id: 'kandang_kambing', name: 'Kandang Kambing', category: 'kandang', icon: '🐐', cost: 85, w: 3.6, d: 3.0, radius: 2.1, desc: 'Paddock kambing berpanggung bersih & pagar kayu kuat.' },
  { id: 'kandang_bebek', name: 'Kandang Bebek', category: 'kandang', icon: '🦆', cost: 70, w: 3.6, d: 3.0, radius: 2.1, desc: 'Gubuk bebek lengkap dengan kolam air jernih mini di sampingnya.' },
  { id: 'gudang', name: 'Gudang Pakan', category: 'fasilitas', icon: '🏚️', cost: 90, w: 3.8, d: 3.2, radius: 2.2, storage: true, desc: 'Gudang kering berventilasi baik untuk menyimpan stok pakan & hasil.' },
  { id: 'lumbung', name: 'Lumbung Panen', category: 'fasilitas', icon: '🏛️', cost: 130, w: 4.4, d: 3.8, radius: 2.6, storage: true, desc: 'Lumbung beratap melengkung tempat menyimpan gandum & jagung kering.' },
  { id: 'dapur_luar', name: 'Dapur Luar', category: 'fasilitas', icon: '🍳', cost: 95, w: 3.2, d: 2.8, radius: 2.0, cookable: true, desc: 'Tungku memasak terbuka dengan api hangat untuk mengolah resep.' },
  { id: 'kebun_hias', name: 'Kebun Bunga & Sayur', category: 'taman', icon: '🌷', cost: 40, w: 3.2, d: 2.6, radius: 1.8, desc: 'Bedengan kayu berisi sayuran, labu, dan bunga warna-warni.' },
  { id: 'penyimpanan', name: 'Kotak Penyimpanan', category: 'fasilitas', icon: '📦', cost: 45, w: 2.0, d: 1.6, radius: 1.3, storage: true, desc: 'Peti kayu luar ruang terhubung langsung ke Penyimpanan Rumah.' },
  { id: 'pagar_gerbang', name: 'Pagar & Gerbang', category: 'taman', icon: '🚧', cost: 22, w: 3.6, d: 0.7, radius: 1.4, desc: 'Pagar kayu berpintu gerbang untuk menata batas peternakan.' },
  { id: 'dekorasi_taman', name: 'Bangku & Lentera Taman', category: 'taman', icon: '🪴', cost: 35, w: 2.4, d: 1.8, radius: 1.4, desc: 'Sudut santai berisi bangku kayu, pot bunga, dan lentera hangat.' },
  { id: 'kolam_hias', name: 'Kolam Hias Ikan', category: 'taman', icon: '🪷', cost: 65, w: 3.4, d: 3.0, radius: 1.9, desc: 'Kolam batu hias dengan air jernih, teratai, dan batu taman.' }
];

export const BUILDING_MAP = Object.fromEntries(BUILDING_CATALOG.map((b) => [b.id, b]));

export const FURNITURE_CATALOG = [
  { id: 'sofa', name: 'Sofa Empuk', icon: '🛋️', cost: 30, w: 2.2, d: 1.0, interact: 'sit', desc: 'Tempat duduk santai di ruang tamu.' },
  { id: 'meja_tamu', name: 'Meja Tamu', icon: '☕', cost: 18, w: 1.2, d: 0.8, interact: 'decor', desc: 'Meja kayu rendah dengan cangkir teh hangat.' },
  { id: 'kursi_kayu', name: 'Kursi Kayu', icon: '🪑', cost: 15, w: 0.7, d: 0.7, interact: 'sit', desc: 'Kursi nyaman yang bisa diputar sesukamu.' },
  { id: 'tempat_tidur', name: 'Tempat Tidur', icon: '🛏️', cost: 50, w: 1.8, d: 2.2, interact: 'sleep', desc: 'Tidur untuk memulihkan energi & lanjut ke pagi.' },
  { id: 'kompor_dapur', name: 'Tungku & Kompor', icon: '🍳', cost: 45, w: 1.8, d: 0.9, interact: 'cook', desc: 'Masak 7 resep lezat dari hasil peternakan.' },
  { id: 'lemari_pakaian', name: 'Lemari Pakaian', icon: '👗', cost: 35, w: 1.4, d: 0.7, interact: 'wardrobe', desc: 'Ganti pakaian, rambut, dan ekspresi Peternak.' },
  { id: 'rak_simpan', name: 'Rak Penyimpanan', icon: '🗄️', cost: 32, w: 1.6, d: 0.7, interact: 'storage', desc: 'Simpan & ambil hasil panen, pakan, dan masakan.' },
  { id: 'bak_mandi', name: 'Bak Mandi Hangat', icon: '🛁', cost: 48, w: 1.6, d: 1.0, interact: 'bath', desc: 'Segarkan diri (+30 energi Peternak).' },
  { id: 'lampu_berdiri', name: 'Lampu Berdiri', icon: '🛋', cost: 16, w: 0.6, d: 0.6, interact: 'decor', desc: 'Lampu hias hangat untuk mempercantik sudut kamar.' },
  { id: 'karpet_tenun', name: 'Karpet Tenun', icon: '🧶', cost: 20, w: 2.6, d: 1.8, interact: 'decor', desc: 'Karpet warna-warni mengikuti tema rumah.' },
  { id: 'tanaman_hias', name: 'Tanaman Hias', icon: '🪴', cost: 14, w: 0.7, d: 0.7, interact: 'decor', desc: 'Pot tanaman hijau penyegar udara ruangan.' },
  { id: 'lukisan_dinding', name: 'Bingkai Pajangan', icon: '🖼️', cost: 22, w: 1.4, d: 0.4, interact: 'decor', desc: 'Hiasan pajangan bernuansa lembah Nusantara.' }
];

export const FURNITURE_MAP = Object.fromEntries(FURNITURE_CATALOG.map((f) => [f.id, f]));

function makeMat(hexOrStr, roughness = 0.85, metalness = 0.04, opts = {}) {
  return new THREE.MeshStandardMaterial({ color: new THREE.Color(hexOrStr), roughness, metalness, ...opts });
}

function addBox(parent, w, h, d, mat, x, y, z, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  if (rx || ry || rz) m.rotation.set(rx, ry, rz);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function getWindowColors(styleCfg = {}) {
  const found = WINDOW_STYLES.find((w) => w.id === styleCfg.windowStyle) || WINDOW_STYLES[0];
  return found;
}

export function createBuildingMesh(typeId, styleCfg = {}, isGhost = false) {
  const g = new THREE.Group();
  const wallMat = makeMat(styleCfg.wallColor || '#f3ead8', 0.9);
  const roofMat = makeMat(styleCfg.roofColor || '#b5543c', 0.76);
  const doorMat = makeMat(styleCfg.doorColor || '#6f451f', 0.84);
  const woodMat = makeMat('#7a5130', 0.88);
  const darkWood = makeMat('#4f331c', 0.92);
  const stoneMat = makeMat('#8d8980', 0.94);
  const winCfg = getWindowColors(styleCfg);
  const winMat = makeMat(winCfg.color, 0.28, 0.15, { emissive: new THREE.Color(winCfg.emissive), emissiveIntensity: 0.45 });
  const bushMat = makeMat('#4d8f3c', 0.9);
  const hayMat = makeMat('#e3c164', 0.92);
  const waterMat = makeMat('#38a3be', 0.18, 0.18, { transparent: true, opacity: 0.88 });

  if (typeId === 'rumah_utama') {
    // Stone foundation
    addBox(g, 5.2, 0.36, 4.4, stoneMat, 0, 0.18, 0);
    // Main walls
    addBox(g, 4.8, 2.3, 4.0, wallMat, 0, 1.5, 0);
    // Corner timber framing
    [-2.42, 2.42].forEach((cx) => [-2.02, 2.02].forEach((cz) => addBox(g, 0.18, 2.36, 0.18, darkWood, cx, 1.5, cz)));
    // Pitched two-slope overhanging roof
    const slopeL = addBox(g, 5.5, 0.22, 3.0, roofMat, 0, 3.15, -1.15, 0.56);
    const slopeR = addBox(g, 5.5, 0.22, 3.0, roofMat, 0, 3.15, 1.15, -0.56);
    // Ridge beam
    addBox(g, 5.6, 0.2, 0.24, darkWood, 0, 3.92, 0);
    // Gable triangles (approx stepped boxes)
    addBox(g, 4.78, 0.65, 2.4, wallMat, 0, 2.95, 0);
    addBox(g, 4.76, 0.5, 1.1, wallMat, 0, 3.45, 0);
    // Chimney
    addBox(g, 0.65, 1.4, 0.65, stoneMat, 1.55, 3.7, -0.8);
    addBox(g, 0.82, 0.14, 0.82, darkWood, 1.55, 4.42, -0.8);
    // Front door & cozy porch
    addBox(g, 2.2, 0.18, 1.1, woodMat, 0, 0.14, 2.35);
    addBox(g, 0.98, 1.58, 0.14, doorMat, 0, 1.15, 2.02);
    addBox(g, 0.12, 0.12, 0.12, makeMat('#f4c44e', 0.35, 0.7), 0.32, 1.1, 2.1);
    // Porch roof awning & posts
    addBox(g, 2.35, 0.14, 1.2, roofMat, 0, 2.28, 2.4, 0.25);
    [-1.0, 1.0].forEach((px) => addBox(g, 0.14, 2.1, 0.14, darkWood, px, 1.2, 2.75));
    // Glowing warm windows + flower boxes
    [-1.55, 1.55].forEach((wx) => {
      addBox(g, 0.82, 0.74, 0.12, darkWood, wx, 1.62, 2.0);
      addBox(g, 0.66, 0.58, 0.15, winMat, wx, 1.62, 2.01);
      addBox(g, 0.86, 0.18, 0.24, woodMat, wx, 1.16, 2.14);
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 6), makeMat(wx < 0 ? '#e76f51' : '#f4a261', 0.8));
      fl.position.set(wx, 1.32, 2.14);
      g.add(fl);
    });
    // Side windows
    [-2.41, 2.41].forEach((sx) => addBox(g, 0.12, 0.68, 0.76, winMat, sx, 1.65, -0.2));
    // Warm porch lantern
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), makeMat('#ffe082', 0.2, 0, { emissive: new THREE.Color('#ffaa2b'), emissiveIntensity: 1.0 }));
    lantern.position.set(0.75, 2.05, 2.42);
    g.add(lantern);
    // Keep unused warning clean
    slopeL.castShadow = true; slopeR.castShadow = true;
  } else if (typeId === 'kandang_ayam') {
    addBox(g, 2.8, 0.16, 2.2, woodMat, 0, 0.08, 0);
    addBox(g, 2.5, 1.35, 1.9, makeMat('#f2d49c', 0.9), 0, 0.84, 0);
    addBox(g, 2.9, 0.16, 1.45, roofMat, 0, 1.72, -0.58, 0.52);
    addBox(g, 2.9, 0.16, 1.45, roofMat, 0, 1.72, 0.58, -0.52);
    addBox(g, 0.62, 0.72, 0.12, doorMat, 0, 0.55, 0.96);
    addBox(g, 1.1, 0.12, 0.85, woodMat, 0, 0.1, 1.32, 0.24);
    addBox(g, 0.7, 0.45, 0.5, hayMat, -1.05, 0.35, 0.2);
    [-0.9, 0.9].forEach((fx) => addBox(g, 0.12, 0.65, 0.12, darkWood, fx, 0.38, 1.25));
  } else if (typeId === 'kandang_sapi') {
    addBox(g, 4.4, 0.12, 3.4, makeMat('#a8875b', 0.96), 0, 0.06, 0);
    // Rear shelter wall & 4 posts
    addBox(g, 4.2, 2.0, 0.22, wallMat, 0, 1.12, -1.55);
    [-2.05, 2.05].forEach((px) => [-1.55, 1.55].forEach((pz) => addBox(g, 0.2, 2.15, 0.2, darkWood, px, 1.15, pz)));
    addBox(g, 4.8, 0.2, 2.4, roofMat, 0, 2.48, -0.82, 0.42);
    addBox(g, 4.8, 0.2, 2.4, roofMat, 0, 2.48, 0.82, -0.42);
    // Feeding trough filled with green grass
    addBox(g, 1.8, 0.42, 0.6, woodMat, -0.9, 0.32, 1.15);
    addBox(g, 1.6, 0.18, 0.44, bushMat, -0.9, 0.52, 1.15);
    addBox(g, 0.8, 0.55, 0.8, hayMat, 1.35, 0.4, -0.9);
  } else if (typeId === 'kandang_kambing') {
    addBox(g, 3.4, 0.26, 2.6, woodMat, 0, 0.34, 0);
    [-1.55, 1.55].forEach((px) => [-1.15, 1.15].forEach((pz) => addBox(g, 0.16, 1.65, 0.16, darkWood, px, 0.9, pz)));
    addBox(g, 3.2, 1.15, 0.16, wallMat, 0, 1.0, -1.15);
    addBox(g, 3.8, 0.16, 3.1, roofMat, 0, 1.98, 0, 0.12);
    addBox(g, 0.9, 0.12, 1.25, woodMat, 0, 0.2, 1.65, 0.34);
    addBox(g, 3.4, 0.1, 0.1, darkWood, 0, 0.8, 1.18);
  } else if (typeId === 'kandang_bebek') {
    addBox(g, 3.4, 0.1, 2.8, makeMat('#c9ba8e', 0.96), 0, 0.05, 0);
    addBox(g, 1.7, 1.1, 1.5, wallMat, -0.75, 0.65, -0.5);
    addBox(g, 2.0, 0.16, 1.9, roofMat, -0.75, 1.38, -0.5, 0.15);
    addBox(g, 0.52, 0.58, 0.1, doorMat, -0.75, 0.4, 0.27);
    const pond = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.0, 0.14, 18), waterMat);
    pond.position.set(0.85, 0.08, 0.3);
    g.add(pond);
  } else if (typeId === 'gudang') {
    addBox(g, 3.6, 0.28, 3.0, stoneMat, 0, 0.14, 0);
    addBox(g, 3.4, 2.1, 2.8, wallMat, 0, 1.3, 0);
    addBox(g, 3.9, 0.18, 2.1, roofMat, 0, 2.66, -0.82, 0.52);
    addBox(g, 3.9, 0.18, 2.1, roofMat, 0, 2.66, 0.82, -0.52);
    addBox(g, 1.35, 1.65, 0.14, doorMat, 0, 1.08, 1.42);
    addBox(g, 0.72, 0.52, 0.58, makeMat('#b8894c', 0.88), -1.15, 0.42, 1.75);
    addBox(g, 0.56, 0.42, 0.52, hayMat, 1.1, 0.36, 1.75);
  } else if (typeId === 'lumbung') {
    addBox(g, 4.2, 0.3, 3.6, stoneMat, 0, 0.15, 0);
    addBox(g, 3.9, 2.4, 3.3, makeMat('#a83a2d', 0.84), 0, 1.5, 0);
    // Gambrel style double-slope barn roof
    addBox(g, 4.4, 0.2, 2.4, roofMat, 0, 3.12, -1.0, 0.62);
    addBox(g, 4.4, 0.2, 2.4, roofMat, 0, 3.12, 1.0, -0.62);
    addBox(g, 4.4, 0.2, 1.5, roofMat, 0, 3.76, 0);
    // White X-cross double doors
    addBox(g, 1.85, 1.9, 0.14, darkWood, 0, 1.2, 1.68);
    addBox(g, 1.65, 0.12, 0.16, wallMat, 0, 1.2, 1.7, 0, 0, 0.78);
    addBox(g, 1.65, 0.12, 0.16, wallMat, 0, 1.2, 1.7, 0, 0, -0.78);
    addBox(g, 0.9, 0.62, 0.14, winMat, 0, 2.7, 1.68);
  } else if (typeId === 'dapur_luar') {
    addBox(g, 3.0, 0.16, 2.6, stoneMat, 0, 0.08, 0);
    // Brick hearth oven with glowing fire
    addBox(g, 1.25, 1.15, 1.1, stoneMat, -0.75, 0.72, -0.4);
    const fire = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), makeMat('#ff7b00', 0.2, 0, { emissive: new THREE.Color('#ff5400'), emissiveIntensity: 1.2 }));
    fire.position.set(-0.75, 0.65, 0.08);
    g.add(fire);
    // Chimney
    addBox(g, 0.42, 1.2, 0.42, stoneMat, -0.75, 1.85, -0.5);
    // Prep counter & hanging pot
    addBox(g, 1.2, 0.78, 0.9, woodMat, 0.75, 0.55, -0.35);
    addBox(g, 0.5, 0.36, 0.5, makeMat('#3a3a3c', 0.35, 0.7), -0.75, 1.48, -0.4);
    [-1.35, 1.35].forEach((px) => [-1.1, 1.1].forEach((pz) => addBox(g, 0.14, 2.0, 0.14, darkWood, px, 1.08, pz)));
    addBox(g, 3.3, 0.16, 2.9, roofMat, 0, 2.18, 0, 0.1);
  } else if (typeId === 'kebun_hias') {
    addBox(g, 3.0, 0.24, 2.4, woodMat, 0, 0.12, 0);
    addBox(g, 2.7, 0.26, 2.1, makeMat('#5e3d21', 0.98), 0, 0.15, 0);
    const colors = ['#e63946', '#f4a261', '#ffbe0b', '#9b5de5', '#2a9d8f'];
    for (let i = 0; i < 6; i++) {
      const fx = -0.9 + (i % 3) * 0.9;
      const fz = i < 3 ? -0.48 : 0.48;
      const stem = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), bushMat);
      stem.position.set(fx, 0.42, fz);
      g.add(stem);
      const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), makeMat(colors[i % colors.length], 0.65));
      bloom.position.set(fx, 0.64, fz);
      g.add(bloom);
    }
  } else if (typeId === 'penyimpanan') {
    addBox(g, 1.65, 0.85, 1.05, woodMat, 0, 0.44, 0);
    addBox(g, 1.72, 0.18, 1.12, darkWood, 0, 0.92, 0);
    addBox(g, 0.24, 0.24, 0.08, makeMat('#f4c44e', 0.3, 0.7), 0, 0.72, 0.56);
    [-0.62, 0.62].forEach((bx) => addBox(g, 0.1, 0.88, 1.08, darkWood, bx, 0.45, 0));
  } else if (typeId === 'pagar_gerbang') {
    [-1.65, -0.68, 0.68, 1.65].forEach((px) => addBox(g, 0.16, 0.98, 0.16, darkWood, px, 0.49, 0));
    [-1.16, 1.16].forEach((rx) => {
      addBox(g, 0.98, 0.1, 0.09, woodMat, rx, 0.36, 0);
      addBox(g, 0.98, 0.1, 0.09, woodMat, rx, 0.72, 0);
    });
    // Swing gate middle
    addBox(g, 1.24, 0.09, 0.09, makeMat('#b07d4f', 0.85), 0, 0.36, 0.08);
    addBox(g, 1.24, 0.09, 0.09, makeMat('#b07d4f', 0.85), 0, 0.72, 0.08);
  } else if (typeId === 'dekorasi_taman') {
    addBox(g, 1.65, 0.12, 0.62, woodMat, 0, 0.44, 0);
    addBox(g, 1.65, 0.48, 0.1, woodMat, 0, 0.74, -0.26);
    [-0.68, 0.68].forEach((lx) => addBox(g, 0.12, 0.44, 0.52, darkWood, lx, 0.22, 0));
    // Potted plant & garden lantern
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.38, 10), makeMat('#b5543c', 0.85));
    pot.position.set(-1.05, 0.19, 0.25);
    g.add(pot);
    const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), bushMat);
    leaf.position.set(-1.05, 0.56, 0.25);
    g.add(leaf);
    addBox(g, 0.1, 1.35, 0.1, darkWood, 1.05, 0.68, -0.2);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), makeMat('#ffe082', 0.2, 0, { emissive: new THREE.Color('#ffaa2b'), emissiveIntensity: 1.0 }));
    bulb.position.set(1.05, 1.42, -0.2);
    g.add(bulb);
  } else {
    // kolam_hias
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.72, 0.22, 18), stoneMat);
    rim.position.y = 0.11;
    rim.receiveShadow = true;
    g.add(rim);
    const water = new THREE.Mesh(new THREE.CylinderGeometry(1.36, 1.36, 0.18, 18), waterMat);
    water.position.y = 0.14;
    g.add(water);
    // Lily pads & lotus flower
    [[-0.45, 0.28], [0.5, -0.2]].forEach(([lx, lz], i) => {
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 12), makeMat('#3a9d4a', 0.82));
      pad.position.set(lx, 0.24, lz);
      g.add(pad);
      if (i === 0) {
        const lotus = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), makeMat('#f28482', 0.6));
        lotus.position.set(lx, 0.3, lz);
        g.add(lotus);
      }
    });
  }

  if (isGhost) {
    g.traverse((ch) => {
      if (ch.isMesh && ch.material) {
        ch.material = new THREE.MeshStandardMaterial({
          color: 0x38b000,
          emissive: 0x2b9348,
          emissiveIntensity: 0.45,
          transparent: true,
          opacity: 0.52,
          depthWrite: false
        });
        ch.castShadow = false;
      }
    });
  }
  return g;
}

export function createFurnitureMesh(typeId, styleCfg = {}, isGhost = false) {
  const g = new THREE.Group();
  const woodMat = makeMat(styleCfg.doorColor || '#7a5130', 0.82);
  const darkWood = makeMat('#4a2f1a', 0.9);
  const cushionMat = makeMat(styleCfg.rugColor || '#c97a16', 0.86);
  const creamMat = makeMat('#f5efe0', 0.88);
  const stoneMat = makeMat('#cfd6da', 0.42, 0.12);
  const leafMat = makeMat('#3e9444', 0.86);

  if (typeId === 'sofa') {
    addBox(g, 2.0, 0.34, 0.88, cushionMat, 0, 0.28, 0);
    addBox(g, 2.0, 0.56, 0.22, cushionMat, 0, 0.62, -0.34);
    addBox(g, 0.22, 0.46, 0.88, woodMat, -0.96, 0.38, 0);
    addBox(g, 0.22, 0.46, 0.88, woodMat, 0.96, 0.38, 0);
  } else if (typeId === 'meja_tamu') {
    addBox(g, 1.15, 0.1, 0.72, woodMat, 0, 0.44, 0);
    [-0.48, 0.48].forEach((lx) => [-0.28, 0.28].forEach((lz) => addBox(g, 0.08, 0.44, 0.08, darkWood, lx, 0.22, lz)));
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.1, 10), creamMat);
    cup.position.set(0.18, 0.54, 0.05);
    g.add(cup);
  } else if (typeId === 'kursi_kayu') {
    addBox(g, 0.56, 0.08, 0.56, woodMat, 0, 0.42, 0);
    addBox(g, 0.56, 0.54, 0.08, woodMat, 0, 0.72, -0.24);
    [-0.22, 0.22].forEach((lx) => [-0.22, 0.22].forEach((lz) => addBox(g, 0.07, 0.42, 0.07, darkWood, lx, 0.21, lz)));
  } else if (typeId === 'tempat_tidur') {
    addBox(g, 1.65, 0.28, 2.1, woodMat, 0, 0.2, 0);
    addBox(g, 1.5, 0.22, 1.95, creamMat, 0, 0.42, 0);
    addBox(g, 1.52, 0.24, 1.25, cushionMat, 0, 0.46, 0.32);
    addBox(g, 1.68, 0.88, 0.14, darkWood, 0, 0.56, -1.02);
    addBox(g, 0.55, 0.16, 0.36, creamMat, -0.36, 0.56, -0.68);
    addBox(g, 0.55, 0.16, 0.36, creamMat, 0.36, 0.56, -0.68);
  } else if (typeId === 'kompor_dapur') {
    addBox(g, 1.7, 0.84, 0.8, makeMat('#7f8c8d', 0.75, 0.18), 0, 0.42, 0);
    addBox(g, 1.74, 0.08, 0.84, makeMat('#3a3e42', 0.55, 0.35), 0, 0.86, 0);
    // Two burners & boiling pot
    [-0.4, 0.4].forEach((bx) => {
      const burner = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 12), makeMat('#2b2d30', 0.4));
      burner.position.set(bx, 0.91, 0);
      g.add(burner);
    });
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.28, 12), makeMat('#d9534f', 0.35, 0.4));
    pot.position.set(-0.4, 1.07, 0);
    g.add(pot);
    const glow = new THREE.Mesh(new THREE.RingGeometry(0.12, 0.2, 12), makeMat('#ff7b00', 0.2, 0, { emissive: new THREE.Color('#ff5400'), emissiveIntensity: 1.0, side: THREE.DoubleSide }));
    glow.rotation.x = -Math.PI / 2;
    glow.position.set(0.4, 0.94, 0);
    glow.name = 'burnerGlow';
    g.add(glow);
  } else if (typeId === 'lemari_pakaian') {
    addBox(g, 1.35, 1.85, 0.62, woodMat, 0, 0.92, 0);
    addBox(g, 0.05, 1.75, 0.06, darkWood, 0, 0.92, 0.32);
    [-0.14, 0.14].forEach((kx) => addBox(g, 0.06, 0.16, 0.08, makeMat('#f4c44e', 0.3, 0.7), kx, 0.95, 0.35));
  } else if (typeId === 'rak_simpan') {
    addBox(g, 1.55, 1.65, 0.6, darkWood, 0, 0.82, 0);
    [0.35, 0.85, 1.32].forEach((sy) => addBox(g, 1.42, 0.06, 0.56, woodMat, 0, sy, 0.02));
    addBox(g, 0.45, 0.34, 0.42, makeMat('#d9a441', 0.85), -0.4, 0.56, 0.04);
    addBox(g, 0.45, 0.34, 0.42, makeMat('#5c8374', 0.85), 0.4, 1.06, 0.04);
  } else if (typeId === 'bak_mandi') {
    addBox(g, 1.55, 0.58, 0.9, stoneMat, 0, 0.29, 0);
    const bathWater = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.08, 0.68), makeMat('#56cfe1', 0.16, 0.12, { transparent: true, opacity: 0.86 }));
    bathWater.position.set(0, 0.56, 0);
    g.add(bathWater);
    addBox(g, 0.1, 0.42, 0.1, makeMat('#adb5bd', 0.25, 0.8), 0.62, 0.72, 0);
  } else if (typeId === 'lampu_berdiri') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.08, 12), darkWood);
    base.position.y = 0.04;
    g.add(base);
    addBox(g, 0.07, 1.4, 0.07, darkWood, 0, 0.76, 0);
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 0.34, 12), makeMat('#fff3cc', 0.35, 0, { emissive: new THREE.Color('#ffbe55'), emissiveIntensity: 0.85 }));
    shade.position.y = 1.52;
    g.add(shade);
  } else if (typeId === 'karpet_tenun') {
    addBox(g, 2.5, 0.04, 1.7, cushionMat, 0, 0.02, 0);
    addBox(g, 2.0, 0.048, 1.25, creamMat, 0, 0.025, 0);
    addBox(g, 1.5, 0.052, 0.85, cushionMat, 0, 0.028, 0);
  } else if (typeId === 'tanaman_hias') {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.17, 0.42, 10), makeMat('#b5543c', 0.86));
    pot.position.y = 0.21;
    g.add(pot);
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), leafMat);
    crown.position.y = 0.68;
    g.add(crown);
  } else {
    // lukisan_dinding
    addBox(g, 1.25, 0.86, 0.08, darkWood, 0, 1.4, 0);
    addBox(g, 1.08, 0.7, 0.1, makeMat('#7ecbf7', 0.6), 0, 1.4, 0.01);
    const hill = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.28, 0.11), leafMat);
    hill.position.set(0, 1.2, 0.02);
    g.add(hill);
  }

  if (isGhost) {
    g.traverse((ch) => {
      if (ch.isMesh && ch.material) {
        ch.material = new THREE.MeshStandardMaterial({
          color: 0x38b000,
          emissive: 0x2b9348,
          emissiveIntensity: 0.45,
          transparent: true,
          opacity: 0.52,
          depthWrite: false
        });
        ch.castShadow = false;
      }
    });
  }
  return g;
}

export function setGhostState(group, isValid) {
  const col = isValid ? 0x38b000 : 0xe63946;
  const em = isValid ? 0x2b9348 : 0xb5172a;
  group.traverse((ch) => {
    if (ch.isMesh && ch.material) {
      ch.material.color.setHex(col);
      if (ch.material.emissive) ch.material.emissive.setHex(em);
    }
  });
}
