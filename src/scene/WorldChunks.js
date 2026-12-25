import * as THREE from 'three';
import { inPenRect, WORKSHOP_POS } from './layout.js';
import { getTerrainHeight } from './terrain.js';
import { REGIONS } from '../data/content.js';

export const CHUNK_SIZE = 16;
export const CHUNK_MIN = -4;
export const CHUNK_MAX = 4;

export const WORLD_STATIONS = [
  {
    id: 'papan_literasi',
    name: 'Papan Literasi Kandang',
    zone: 'Lembah Hijau',
    icon: '📖',
    actionLabel: 'Pilah Pakan Cerdas',
    description: 'Baca label pakan aman & beracun sebelum memberi makan ternak.',
    x: -0.6,
    z: -4.2,
    radius: 3.4
  },
  {
    id: 'rumah_olah',
    name: 'Rumah Olah & Gudang',
    zone: 'Lembah Hijau',
    icon: '🧀',
    actionLabel: 'Olah Produk',
    description: 'Olah susu→keju, telur→kue, gandum→tepung, buah→selai, dan wol→benang.',
    x: WORKSHOP_POS.x,
    z: WORKSHOP_POS.z + 1.4,
    radius: 3.2
  },
  {
    id: 'kebun_hijauan',
    name: 'Perkebunan Hijauan',
    zone: 'Lembah Hijau',
    icon: '🌿',
    actionLabel: 'Petik Pakan Segar',
    description: 'Kebun rumput gajah & jagung bebas pestisida milik peternakan.',
    x: 20.5,
    z: 1.5,
    radius: 4.5
  },
  {
    id: 'balai_desa',
    name: 'Rumah & Balai Desa',
    zone: 'Desa Kecil',
    icon: '🏡',
    actionLabel: 'Cerita & Dilema Warga',
    description: 'Rumah tetangga & tempat belajar empati bersama sesama Peternak.',
    x: -24.0,
    z: -4.5,
    radius: 4.6
  },
  {
    id: 'pos_drh',
    name: 'Pos drh. Sari',
    zone: 'Bukit Berangin',
    icon: '🏥',
    actionLabel: 'Radio drh. Sari',
    description: 'Klinik kesehatan ternak & penyuluhan audio dokter hewan desa.',
    x: 2.0,
    z: -24.5,
    radius: 4.6
  },
  {
    id: 'warung_koperasi',
    name: 'Warung Koperasi',
    zone: 'Pasar Cerah',
    icon: '🏪',
    actionLabel: 'Toko & Benih',
    description: 'Beli pakan bersih, benih tanaman, obat, dan adopsi ternak (+15% jual).',
    x: -14.5,
    z: 22.0,
    radius: 4.5
  },
  {
    id: 'dermaga_danau',
    name: 'Dermaga Danau Biru',
    zone: 'Danau Biru',
    icon: '🌊',
    actionLabel: 'Ambil Air Danau',
    description: 'Danau jernih untuk mengambil air bersih dan kangkung segar.',
    x: 28.0,
    z: -22.0,
    radius: 4.8
  },
  {
    id: 'gazebo_bunga',
    name: 'Gazebo Taman Bunga',
    zone: 'Taman Bunga',
    icon: '🌸',
    actionLabel: 'Petik Buah & Benih',
    description: 'Taman bunga asri untuk memetik buah berry dan benih buah.',
    x: 8.0,
    z: 33.0,
    radius: 4.8
  },
  {
    id: 'hutan_beri',
    name: 'Celah Hutan Emas',
    zone: 'Hutan Emas',
    icon: '🍂',
    actionLabel: 'Cari Buah Liar',
    description: 'Hutan rimbun kaya buah liar, benih gandum, dan rumput.',
    x: 31.0,
    z: 23.0,
    radius: 4.8
  },
  {
    id: 'pondok_salju',
    name: 'Pondok Lembah Salju',
    zone: 'Lembah Salju',
    icon: '❄️',
    actionLabel: 'Air Pegunungan',
    description: 'Mata air pegunungan segar & persediaan vitamin ternak.',
    x: -32.0,
    z: -29.0,
    radius: 4.8
  },
  {
    id: 'dermaga_pelabuhan',
    name: 'Dermaga Pelabuhan',
    zone: 'Kota Pelabuhan',
    icon: '⚓',
    actionLabel: 'Pasar Ekspor (+25%)',
    description: 'Pasar pelabuhan dengan bonus +25% untuk barang olahan!',
    x: 42.0,
    z: 0.0,
    radius: 5.0
  }
];

function seededRandom(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export class WorldChunkManager {
  constructor(scene) {
    this.scene = scene;
    this.chunks = new Map();
    this.obstacles = []; // { x, z, r }
    this.animatedObjects = [];
    this.lanternMats = [];
    this.seasonGroundMat = [];
    this.windStrength = 1.0;
    this.nightFactor = 0.0;
    this.frustum = new THREE.Frustum();
    this.projScreenMatrix = new THREE.Matrix4();
    this.tmpCenter = new THREE.Vector3();
    this.matCache = new Map();
    this.geoCache = new Map();
    this._initGrid();
  }

  _mat(color, roughness = 0.85, metalness = 0.02, emissive = 0x000000, emissiveIntensity = 0) {
    const key = `${color}|${roughness}|${metalness}|${emissive}|${emissiveIntensity}`;
    if (!this.matCache.has(key)) {
      const m = new THREE.MeshStandardMaterial({ color, roughness, metalness, emissive, emissiveIntensity });
      this.matCache.set(key, m);
      if (emissive !== 0x000000 && emissiveIntensity > 0) this.lanternMats.push(m);
    }
    return this.matCache.get(key);
  }

  _geo(key, factory) {
    if (!this.geoCache.has(key)) {
      this.geoCache.set(key, factory());
    }
    return this.geoCache.get(key);
  }

  _initGrid() {
    for (let cx = CHUNK_MIN; cx <= CHUNK_MAX; cx++) {
      for (let cz = CHUNK_MIN; cz <= CHUNK_MAX; cz++) {
        const minX = cx * CHUNK_SIZE - CHUNK_SIZE / 2;
        const maxX = minX + CHUNK_SIZE;
        const minZ = cz * CHUNK_SIZE - CHUNK_SIZE / 2;
        const maxZ = minZ + CHUNK_SIZE;
        const key = `${cx},${cz}`;
        const bounds = new THREE.Box3(
          new THREE.Vector3(minX, -1, minZ),
          new THREE.Vector3(maxX, 10, maxZ)
        );
        const center = new THREE.Vector3((minX + maxX) / 2, 0, (minZ + maxZ) / 2);
        this.chunks.set(key, {
          key,
          cx,
          cz,
          bounds,
          center,
          built: false,
          visible: false,
          revealT: 0,
          group: null
        });
      }
    }

    // Core collision circles for landmark structures
    this.obstacles.push(
      { x: 20.5, z: -2.0, r: 2.2 },  // cart/awning at kebun
      { x: -24.0, z: -8.0, r: 3.6 }, // balai desa house
      { x: 2.0, z: -28.0, r: 3.0 },  // pos drh clinic
      { x: -14.5, z: 24.8, r: 2.4 }  // warung stall
    );
  }

  _addTree(group, x, z, scale = 1) {
    const t = new THREE.Group();
    t.position.set(x, getTerrainHeight(x, z), z);
    const trunk = new THREE.Mesh(
      this._geo('trunk', () => new THREE.CylinderGeometry(0.24, 0.36, 2.5, 8)),
      this._mat(0x70492c, 0.92)
    );
    trunk.scale.setScalar(scale);
    trunk.position.y = 1.25 * scale;
    trunk.castShadow = true;
    t.add(trunk);

    const shades = [0x2d6a4f, 0x40916c, 0x52b788];
    const blobs = [
      [0, 3.05, 0, 1.5], [-0.72, 2.55, 0.42, 1.05], [0.76, 2.5, -0.35, 1.08], [0.1, 3.85, 0.2, 1.02]
    ];
    blobs.forEach(([ox, oy, oz, r], i) => {
      const leaf = new THREE.Mesh(
        this._geo('leaf_blob', () => new THREE.DodecahedronGeometry(1, 1)),
        this._mat(shades[i % shades.length], 0.86)
      );
      leaf.scale.setScalar(r * scale);
      leaf.position.set(ox * scale, oy * scale, oz * scale);
      leaf.castShadow = true;
      leaf.receiveShadow = true;
      t.add(leaf);
    });
    group.add(t);
  }

  _addPalm(group, x, z, scale = 1) {
    const g = new THREE.Group();
    g.position.set(x, getTerrainHeight(x, z), z);
    const trunkMat = this._mat(0x8d6947, 0.9);
    const segGeo = this._geo('palm_seg', () => new THREE.CylinderGeometry(0.18, 0.24, 0.92, 7));
    for (let i = 0; i < 6; i++) {
      const seg = new THREE.Mesh(segGeo, trunkMat);
      seg.scale.setScalar(scale);
      seg.position.set(Math.sin(i * 0.22) * 0.34, (i * 0.82 + 0.45) * scale, 0);
      seg.rotation.z = -0.06;
      seg.castShadow = true;
      g.add(seg);
    }
    const top = new THREE.Group();
    top.position.set(Math.sin(5 * 0.22) * 0.34 + 0.08, 4.9 * scale, 0);
    const frondGeo = this._geo('palm_frond', () => new THREE.BoxGeometry(0.42, 0.11, 2.5));
    const frondMat = this._mat(0x3a8d52, 0.78);
    for (let i = 0; i < 6; i++) {
      const frond = new THREE.Mesh(frondGeo, frondMat);
      const a = (i / 6) * Math.PI * 2;
      frond.scale.setScalar(scale);
      frond.position.set(Math.sin(a) * 1.1 * scale, -0.15, Math.cos(a) * 1.1 * scale);
      frond.rotation.y = a;
      frond.rotation.x = 0.26;
      frond.castShadow = true;
      top.add(frond);
    }
    g.add(top);
    group.add(g);
  }

  _addSaung(group, x, z, rotY = 0) {
    const g = new THREE.Group();
    g.position.set(x, getTerrainHeight(x, z), z);
    g.rotation.y = rotY;
    const bamboo = this._mat(0xc29354, 0.85);
    const roofMat = this._mat(0x9b5a2e, 0.88);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.25, 2.6), bamboo);
    deck.position.y = 0.45;
    deck.castShadow = true;
    deck.receiveShadow = true;
    g.add(deck);
    [[-1.35, -1.05], [1.35, -1.05], [-1.35, 1.05], [1.35, 1.05]].forEach(([px, pz]) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.5, 6), bamboo);
      post.position.set(px, 1.25, pz);
      post.castShadow = true;
      g.add(post);
    });
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.65, 1.35, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.05, 1.0, 0.86);
    roof.position.y = 3.0;
    roof.castShadow = true;
    g.add(roof);
    group.add(g);
  }

  _addPathStrip(group, x, z, w, d) {
    const segW = w >= d ? 8 : 2;
    const segD = d > w ? 8 : 2;
    const geo = new THREE.PlaneGeometry(w, d, segW, segD);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const wx = x + pos.getX(i);
      const wz = z + pos.getZ(i);
      pos.setY(i, getTerrainHeight(wx, wz) + 0.042);
    }
    geo.computeVertexNormals();
    const p = new THREE.Mesh(geo, this._mat(0xc7a272, 0.96));
    p.position.set(x, 0, z);
    p.receiveShadow = true;
    group.add(p);
  }

  _addSignMarker(group, x, z, colorHex = 0x1e5631) {
    const y0 = getTerrainHeight(x, z);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 1.25, 7), this._mat(0x7c532f, 0.9));
    post.position.set(x, y0 + 0.62, z);
    post.castShadow = true;
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.52, 0.1), this._mat(colorHex, 0.72));
    board.position.set(x, y0 + 1.32, z);
    board.castShadow = true;
    const border = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.6, 0.06), this._mat(0xfbf8f0, 0.8));
    border.position.set(x, y0 + 1.32, z - 0.01);
    group.add(post, border, board);
  }

  _buildChunk(chunk) {
    const group = new THREE.Group();
    const { cx, cz, center } = chunk;
    const rng = seededRandom((cx + 11) * 73856093 ^ (cz + 17) * 19349663);

    // Ground meadow/hill/snow coloring is already rendered seamlessly on FarmScene's 72x72 vertex-colored terrain mesh.

    // Special landmark chunks
    if (cx === 0 && cz === 0) {
      // Papan Literasi Kandang (near barn door)
      this._addSignMarker(group, -0.6, -4.2, 0x1e5631);
    } else if (cx === 1 && cz === 0) {
      // Perkebunan Hijauan & Jagung
      this._addPathStrip(group, 15.5, -0.8, 11.0, 2.2);
      const soilMat = this._mat(0x7c5733, 0.96);
      const grassMat = this._mat(0x3a8f49, 0.84);
      const stalkMat = this._mat(0x52a64f, 0.86);
      const cobMat = this._mat(0xf4c44e, 0.72);
      for (let r = 0; r < 3; r++) {
        const bed = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.14, 1.5), soilMat);
        bed.position.set(20.5, 0.07, 1.2 + r * 2.15);
        bed.receiveShadow = true;
        group.add(bed);
        for (let c = 0; c < 6; c++) {
          const px = 17.6 + c * 1.15;
          const pz = 1.2 + r * 2.15;
          const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, r === 1 ? 1.5 : 1.05, 6), r === 1 ? stalkMat : grassMat);
          stalk.position.set(px, r === 1 ? 0.82 : 0.6, pz);
          stalk.castShadow = true;
          group.add(stalk);
          if (r === 1) {
            const cob = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.24, 4, 6), cobMat);
            cob.position.set(px + 0.1, 1.1, pz);
            cob.rotation.z = -0.35;
            group.add(cob);
          } else {
            const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.9, 6), grassMat);
            leaf.position.set(px, 0.85, pz);
            leaf.castShadow = true;
            group.add(leaf);
          }
        }
      }
      this._addSaung(group, 20.5, -2.1, 0);
      this._addSignMarker(group, 17.4, -0.3, 0x2d6a4f);
    } else if (cx === -1 && cz === 0) {
      // Walkway west toward Balai Desa (tree moved clear of 3D farm plots!)
      this._addPathStrip(group, -11.5, -2.0, 9.0, 2.2);
      this._addPalm(group, -13.0, -5.8, 1.05);
      this._addTree(group, -17.4, 6.8, 1.05);
    } else if (cx === -2 && cz === 0) {
      // Rumah Tetangga & Balai Desa (Desa Kecil)
      this._addPathStrip(group, -19.5, -3.5, 10.0, 2.2);
      const house = new THREE.Group();
      house.position.set(-24.0, 0, -8.0);
      const base = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.45, 5.2), this._mat(0xd7cbb8, 0.9));
      base.position.y = 0.22;
      base.receiveShadow = true;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(6.2, 3.0, 4.4), this._mat(0xf5eedb, 0.82));
      wall.position.y = 1.95;
      wall.castShadow = true;
      wall.receiveShadow = true;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(5.1, 2.2, 4), this._mat(0xb24a2f, 0.75));
      roof.rotation.y = Math.PI / 4;
      roof.scale.set(1.18, 1.0, 0.88);
      roof.position.y = 4.45;
      roof.castShadow = true;
      const door = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.1, 0.14), this._mat(0x6b4122, 0.85));
      door.position.set(0, 1.5, 2.22);
      const lanternL = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), this._mat(0xffd166, 0.35, 0, 0xf4a261, 0.65));
      lanternL.position.set(-1.3, 2.45, 2.42);
      const lanternR = lanternL.clone();
      lanternR.position.x = 1.3;
      const bench = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.42, 0.65), this._mat(0x8c5a2f, 0.88));
      bench.position.set(0, 0.42, 3.4);
      bench.castShadow = true;
      house.add(base, wall, roof, door, lanternL, lanternR, bench);
      group.add(house);
      this._addSignMarker(group, -21.2, -3.5, 0x2d6a4f);
      this._addTree(group, -28.8, -2.5, 1.2);
      this._addPalm(group, -28.0, -10.5, 1.15);
    } else if (cx === 0 && cz === -1) {
      // North path to Pos Kesehatan drh. Sari
      this._addPathStrip(group, 1.0, -13.2, 2.2, 6.2);
      this._addTree(group, 5.2, -12.0, 1.15);
      this._addTree(group, -5.2, -13.5, 1.05);
    } else if (cx === 0 && cz === -2) {
      // Bukit Berangin — Pos Kesehatan drh. Sari + Kincir Angin 3D
      this._addPathStrip(group, 1.8, -20.5, 2.2, 9.0);
      const clinic = new THREE.Group();
      clinic.position.set(2.0, getTerrainHeight(2.0, -28.0), -28.0);
      const walls = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.9, 4.0), this._mat(0xfaf8f2, 0.78));
      walls.position.y = 1.45;
      walls.castShadow = true;
      walls.receiveShadow = true;
      const trim = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.45, 4.2), this._mat(0x1e5631, 0.72));
      trim.position.y = 0.25;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(4.4, 1.9, 4), this._mat(0x2d6a4f, 0.72));
      roof.rotation.y = Math.PI / 4;
      roof.scale.set(1.15, 1.0, 0.84);
      roof.position.y = 3.85;
      roof.castShadow = true;
      const door = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.0, 0.14), this._mat(0x2a7f9e, 0.6));
      door.position.set(0, 1.0, 2.02);
      const cH = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.24, 0.1), this._mat(0xc62828, 0.5));
      cH.position.set(0, 2.45, 2.06);
      const cV = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.9, 0.1), this._mat(0xc62828, 0.5));
      cV.position.set(0, 2.45, 2.06);
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 5.2, 6), this._mat(0x6b7280, 0.4, 0.6));
      mast.position.set(3.2, 2.6, -0.5);
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), this._mat(0xf4a261, 0.3, 0, 0xf4a261, 0.85));
      beacon.position.set(3.2, 5.25, -0.5);
      clinic.add(walls, trim, roof, door, cH, cV, mast, beacon);
      group.add(clinic);
      this._addSignMarker(group, 4.6, -24.2, 0xc62828);

      // 3D Windmill (Kincir Angin) atop Bukit Berangin
      const mill = new THREE.Group();
      mill.position.set(-4.5, getTerrainHeight(-4.5, -31.0), -31.0);
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.35, 6.2, 8), this._mat(0xeae2d2, 0.85));
      tower.position.y = 3.1;
      tower.castShadow = true;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(1.05, 1.3, 8), this._mat(0x8d5524, 0.8));
      cap.position.y = 6.8;
      const hub = new THREE.Group();
      hub.position.set(0, 5.6, 0.95);
      for (let i = 0; i < 4; i++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.0, 0.08), this._mat(0xf7efe0, 0.78));
        const a = (i / 4) * Math.PI * 2;
        blade.position.set(Math.sin(a) * 1.5, Math.cos(a) * 1.5, 0);
        blade.rotation.z = -a;
        hub.add(blade);
      }
      mill.add(tower, cap, hub);
      group.add(mill);
      this.animatedObjects.push({ type: 'windmill', obj: hub, chunkKey: chunk.key });
    } else if (cx === -1 && cz === 1) {
      // Path heading south-west to Warung Koperasi (Pasar Cerah)
      this._addPathStrip(group, -10.5, 11.5, 2.2, 11.0);
      this._addTree(group, -14.8, 9.2, 1.12);
    } else if (cx === -1 && cz === 2) {
      // Pasar Cerah — Warung Koperasi + extra colorful market awnings
      const stall = new THREE.Group();
      stall.position.set(-14.5, getTerrainHeight(-14.5, 24.8), 24.8);
      const base = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.0, 2.6), this._mat(0x9a6b3e, 0.88));
      base.position.y = 0.5;
      base.castShadow = true;
      base.receiveShadow = true;
      const awning = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.2, 3.6), this._mat(0xc97a16, 0.72));
      awning.position.set(0, 2.85, -0.2);
      awning.rotation.x = 0.2;
      awning.castShadow = true;
      [[-2.2, -1.1], [2.2, -1.1], [-2.2, 1.1], [2.2, 1.1]].forEach(([px, pz]) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.85, 6), this._mat(0x6f482b, 0.9));
        post.position.set(px, 1.42, pz);
        post.castShadow = true;
        stall.add(post);
      });
      [-1.1, 0, 1.1].forEach((sx, idx) => {
        const sack = new THREE.Mesh(
          new THREE.SphereGeometry(0.45, 10, 8),
          this._mat([0xe6cc8e, 0xd9b36c, 0xf1e1b3][idx], 0.92)
        );
        sack.scale.set(0.95, 1.15, 0.75);
        sack.position.set(sx, 1.38, 0.35);
        sack.castShadow = true;
        stall.add(sack);
      });
      stall.add(base, awning);
      group.add(stall);

      // Extra market tents
      [{ x: -19.8, z: 27.6, c: 0x2d6a4f }, { x: -10.8, z: 28.4, c: 0xb24a2f }].forEach((t) => {
        const tent = new THREE.Group();
        tent.position.set(t.x, getTerrainHeight(t.x, t.z), t.z);
        const roof = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.18, 2.6), this._mat(t.c, 0.76));
        roof.position.y = 2.4;
        roof.rotation.x = 0.16;
        const tbl = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.85, 1.2), this._mat(0x8c5a2f, 0.88));
        tbl.position.y = 0.42;
        tent.add(roof, tbl);
        group.add(tent);
      });
      this._addSignMarker(group, -11.4, 21.8, 0xc97a16);
      this._addPalm(group, -18.5, 22.0, 1.08);
    } else if (cx === 2 && cz === -2) {
      // Danau Biru (Blue Lake) — shimmering lake + wooden dock + reeds + lily pads
      const lakeRim = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 8.6, 0.14, 24), this._mat(0xd7c39a, 0.94));
      lakeRim.position.set(34, 0.04, -30);
      const lake = new THREE.Mesh(
        new THREE.CylinderGeometry(7.3, 7.3, 0.12, 24),
        new THREE.MeshStandardMaterial({ color: 0x2e9bc4, roughness: 0.16, metalness: 0.16, transparent: true, opacity: 0.9 })
      );
      lake.position.set(34, 0.09, -30);
      const pier = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.2, 6.2), this._mat(0x8d5e37, 0.88));
      pier.position.set(28.5, 0.24, -23.2);
      pier.rotation.y = 0.6;
      pier.castShadow = true;
      pier.receiveShadow = true;
      group.add(lakeRim, lake, pier);
      [0, 1, 2, 3].forEach((i) => {
        const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 10), this._mat(0x3a8d52, 0.8));
        pad.position.set(31.5 + Math.cos(i * 1.6) * 2.8, 0.16, -29.0 + Math.sin(i * 1.6) * 2.5);
        group.add(pad);
      });
      this._addSignMarker(group, 27.2, -20.5, 0x2a7f9e);
      this._addPalm(group, 39.0, -25.0, 1.15);
    } else if ((cx === 0 || cx === 1) && cz === 2) {
      // Taman Bunga (Flower Garden) — colorful flower beds + gazebo atop gentle hill
      const beds = cx === 0 ? [[4, 34], [4, 37.5]] : [[12, 33], [12, 37]];
      const cols = [0xef476f, 0xffd166, 0x9b5de5, 0xff9f1c];
      beds.forEach(([bx, bz], idx) => {
        const by = getTerrainHeight(bx, bz);
        const frame = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.18, 1.8), this._mat(0x7c5733, 0.92));
        frame.position.set(bx, by + 0.09, bz);
        group.add(frame);
        for (let i = -1; i <= 1; i++) {
          const bloom = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), this._mat(cols[(idx + i + 4) % cols.length], 0.65));
          bloom.position.set(bx + i * 1.2, by + 0.48, bz);
          group.add(bloom);
        }
      });
      if (cx === 0) {
        const gaz = new THREE.Group();
        gaz.position.set(8.0, getTerrainHeight(8.0, 33.0), 33.0);
        const floor = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.2, 8), this._mat(0xeae2d2, 0.85));
        floor.position.y = 0.1;
        const roof = new THREE.Mesh(new THREE.ConeGeometry(3.2, 1.8, 8), this._mat(0xc95a7e, 0.72));
        roof.position.y = 3.2;
        [0, 1, 2, 3].forEach((i) => {
          const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.5, 6), this._mat(0xfaf8f2, 0.8));
          post.position.set(Math.cos(a) * 2.1, 1.35, Math.sin(a) * 2.1);
          gaz.add(post);
        });
        gaz.add(floor, roof);
        group.add(gaz);
        this._addSignMarker(group, 5.2, 30.8, 0xc95a7e);
      }
    } else if (cx === 2 && cz === 2) {
      // Hutan Emas (Golden Forest) — warm amber trees + berry bushes on hillside
      const goldShades = [0xd4a024, 0xc87d20, 0xe0b238];
      [[27, 26], [35, 25], [37, 32], [29, 34]].forEach(([tx, tz], i) => {
        const ty = getTerrainHeight(tx, tz);
        const trunk = new THREE.Mesh(this._geo('trunk', () => new THREE.CylinderGeometry(0.24, 0.36, 2.5, 8)), this._mat(0x614027, 0.92));
        trunk.position.set(tx, ty + 1.4, tz);
        const crown = new THREE.Mesh(this._geo('leaf_blob', () => new THREE.DodecahedronGeometry(1, 1)), this._mat(goldShades[i % 3], 0.82));
        crown.scale.setScalar(1.9);
        crown.position.set(tx, ty + 3.6, tz);
        crown.castShadow = true;
        group.add(trunk, crown);
      });
      [[31.5, 24.5], [33.5, 27.5]].forEach(([bx, bz]) => {
        const by = getTerrainHeight(bx, bz);
        const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.7, 0), this._mat(0x52893c, 0.85));
        bush.position.set(bx, by + 0.5, bz);
        const berry = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 6), this._mat(0xd62828, 0.5));
        berry.position.set(bx + 0.3, by + 0.72, bz + 0.3);
        group.add(bush, berry);
      });
      this._addSignMarker(group, 29.8, 21.8, 0xc87d20);
    } else if (cx === -2 && cz === -2) {
      // Lembah Salju (Snow Valley) — snow shading is built into FarmScene's 72x72 vertex-colored terrain
      const cabin = new THREE.Group();
      cabin.position.set(-35, getTerrainHeight(-35, -34), -34);
      const walls = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.5, 3.6), this._mat(0x6d4c33, 0.9));
      walls.position.y = 1.25;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(3.8, 1.8, 4), this._mat(0xf4f8fc, 0.88));
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 3.2;
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), this._mat(0xffd166, 0.3, 0, 0xffb703, 0.85));
      lamp.position.set(0, 1.9, 1.95);
      cabin.add(walls, roof, lamp);
      group.add(cabin);
      [[-29, -35], [-38, -28], [-39, -36]].forEach(([px, pz]) => {
        const py = getTerrainHeight(px, pz);
        const cone = new THREE.Mesh(new THREE.ConeGeometry(1.1, 3.4, 7), this._mat(0x2d5a47, 0.88));
        cone.position.set(px, py + 1.9, pz);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.3, 7), this._mat(0xf8fbff, 0.85));
        cap.position.set(px, py + 3.1, pz);
        group.add(cone, cap);
      });
      this._addSignMarker(group, -30.5, -27.5, 0x457b9d);
    } else if (cx === 3 && cz === 0) {
      // Kota Pelabuhan (Harbor Town) — ocean strip, wooden pier, lighthouse, bobbing boat
      const ocean = new THREE.Mesh(
        new THREE.BoxGeometry(16, 0.14, 34),
        new THREE.MeshStandardMaterial({ color: 0x1d7ea8, roughness: 0.18, metalness: 0.18, transparent: true, opacity: 0.92 })
      );
      ocean.position.set(54, 0.04, 0);
      const pier = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.25, 3.2), this._mat(0x8d5e37, 0.88));
      pier.position.set(45.5, 0.22, 0);
      pier.castShadow = true;
      pier.receiveShadow = true;
      const lighthouse = new THREE.Group();
      lighthouse.position.set(47.0, 0, -5.6);
      const lhBase = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.4, 6.2, 10), this._mat(0xfaf8f2, 0.78));
      lhBase.position.y = 3.1;
      const stripe = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.18, 1.4, 10), this._mat(0xc62828, 0.72));
      stripe.position.y = 3.3;
      const lhTop = new THREE.Mesh(new THREE.ConeGeometry(1.0, 1.2, 8), this._mat(0xc62828, 0.7));
      lhTop.position.y = 6.9;
      const beaconPivot = new THREE.Group();
      beaconPivot.position.y = 6.2;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 8), this._mat(0xffe066, 0.2, 0, 0xffc300, 1.2));
      beaconPivot.add(bulb);
      lighthouse.add(lhBase, stripe, lhTop, beaconPivot);

      const boat = new THREE.Group();
      boat.position.set(51.5, 0.18, 4.0);
      const hull = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.65, 1.4), this._mat(0x8a512a, 0.86));
      const sail = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2.2, 4), this._mat(0xfaf8f2, 0.8));
      sail.position.set(0, 1.45, 0);
      boat.add(hull, sail);

      group.add(ocean, pier, lighthouse, boat);
      this._addSignMarker(group, 41.2, 2.2, 0x1d7ea8);
      this.animatedObjects.push({ type: 'boat', obj: boat, baseY: 0.18, chunkKey: chunk.key });
      this.animatedObjects.push({ type: 'beacon', obj: beaconPivot, chunkKey: chunk.key });
    } else {
      // Countryside procedural chunks (trees, palms, LOD detailGroup flowers, outer horizon hills)
      const isOuter = Math.max(Math.abs(cx), Math.abs(cz)) >= 2;
      const treeCount = isOuter ? 3 + Math.floor(rng() * 3) : 1 + Math.floor(rng() * 2);
      for (let i = 0; i < treeCount; i++) {
        const tx = center.x + (rng() - 0.5) * (CHUNK_SIZE - 3.2);
        const tz = center.z + (rng() - 0.5) * (CHUNK_SIZE - 3.2);
        if (inPenRect(tx, tz, 1.4) || Math.abs(tx - 13.8) < 2.6) continue;
        if (WORLD_STATIONS.some((st) => Math.hypot(tx - st.x, tz - st.z) < 7.5 || (Math.abs(tx - st.x) < 5.5 && tz > st.z - 1 && tz < st.z + 13))) continue;
        // Keep scenic hilltop of Bukit Pandang clear for Raka and player sightlines
        if (Math.hypot(tx - 18.0, tz + 14.0) < 6.5) continue;
        const sc = 0.85 + rng() * 0.55;
        if (rng() > 0.32) this._addTree(group, tx, tz, sc);
        else this._addPalm(group, tx, tz, sc);
      }

      const detailGroup = new THREE.Group();
      const flowerColors = [0xffd166, 0xef476f, 0xffffff, 0xff9f1c];
      for (let i = 0; i < 4; i++) {
        const fx = center.x + (rng() - 0.5) * (CHUNK_SIZE - 2.4);
        const fz = center.z + (rng() - 0.5) * (CHUNK_SIZE - 2.4);
        if (inPenRect(fx, fz, 1.0) || Math.abs(fx - 13.8) < 2.4) continue;
        const f = new THREE.Mesh(
          this._geo('flower', () => new THREE.DodecahedronGeometry(0.16, 0)),
          this._mat(flowerColors[i % flowerColors.length], 0.72)
        );
        f.position.set(fx, getTerrainHeight(fx, fz) + 0.14, fz);
        detailGroup.add(f);
      }
      group.add(detailGroup);
      chunk.detailGroup = detailGroup;

      // Distant horizon hills only on the very outer ring (>= 4) so inner hills are 100% walkable
      if (Math.max(Math.abs(cx), Math.abs(cz)) >= 4) {
        const hill = new THREE.Mesh(
          this._geo('hill', () => new THREE.SphereGeometry(1, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)),
          this._mat(0x52893c, 0.98)
        );
        const r = 8.5 + rng() * 4.5;
        hill.scale.set(r, 3.2 + rng() * 2.4, r * 0.88);
        hill.position.set(center.x, -0.35, center.z);
        hill.receiveShadow = true;
        group.add(hill);
      }
    }

    chunk.group = group;
    chunk.built = true;
    chunk.revealT = 0;
    this.scene.add(group);
  }

  _disposeChunk(chunk) {
    if (!chunk.group) return;
    this.scene.remove(chunk.group);
    if (chunk.patchGeo) { chunk.patchGeo.dispose(); chunk.patchGeo = null; }
    if (chunk.snowGeo) { chunk.snowGeo.dispose(); chunk.snowGeo = null; }
    this.animatedObjects = this.animatedObjects.filter((a) => a.chunkKey !== chunk.key);
    chunk.group = null;
    chunk.detailGroup = null;
    chunk.built = false;
    chunk.visible = false;
    chunk.revealT = 0;
  }

  setSightDistance(dist) {
    this.sightDist = dist;
  }

  setWindStrength(w = 1.0) {
    this.windStrength = w;
  }

  setNightFactor(f = 0.0) {
    this.nightFactor = f;
    const intensity = 0.45 + f * 1.4;
    this.lanternMats.forEach((m) => {
      m.emissiveIntensity = intensity;
    });
  }

  setSeasonTheme(seasonKey = 'semi') {
    const tints = { semi: 0x6ca74a, panas: 0x76ad42, gugur: 0x94943e, dingin: 0x9eb3a8 };
    const col = new THREE.Color(tints[seasonKey] || 0x6ca74a);
    this.matCache.forEach((mat, key) => {
      if (key.startsWith('7120714|') || key.startsWith('6791239|') || key.startsWith('7515472|') || key.startsWith('6528068|')) {
        mat.color.lerp(col, 0.2);
      }
    });
  }

  update(playerPos, camera, dt) {
    const sightMax = this.sightDist || 44;
    this.projScreenMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    this.frustum.setFromProjectionMatrix(this.projScreenMatrix);
    this._t = (this._t || 0) + dt;

    let builtThisFrame = 0;

    for (const chunk of this.chunks.values()) {
      const dist = Math.hypot(chunk.center.x - playerPos.x, chunk.center.z - playerPos.z);

      // Unload very distant chunks to stay lightweight on Android WebView
      if (dist > sightMax + 24 && chunk.built && !(chunk.cx === 0 && chunk.cz === 0)) {
        this._disposeChunk(chunk);
        continue;
      }

      const inComfort = dist <= 22;
      const inSight = dist <= sightMax && this.frustum.intersectsBox(chunk.bounds);
      const shouldShow = inComfort || inSight || (chunk.cx === 0 && chunk.cz === 0);

      if (shouldShow && !chunk.built && builtThisFrame < 1) {
        this._buildChunk(chunk);
        builtThisFrame += 1;
      }

      if (chunk.built && chunk.group) {
        chunk.visible = shouldShow;
        chunk.group.visible = shouldShow;
        if (chunk.detailGroup) {
          chunk.detailGroup.visible = dist < 28; // Simple LOD for fine ground details
        }
        if (shouldShow && chunk.revealT < 1) {
          chunk.revealT = Math.min(1, chunk.revealT + dt * 3.0);
          const eased = 1 - Math.pow(1 - chunk.revealT, 3);
          chunk.group.scale.y = 0.05 + 0.95 * eased;
        }
      }
    }

    // Animate living landmarks (windmill blades, lighthouse beacon, bobbing harbor boat)
    for (const item of this.animatedObjects) {
      if (item.type === 'windmill') {
        item.obj.rotation.z -= dt * (0.9 + this.windStrength * 1.15);
      } else if (item.type === 'boat') {
        item.obj.position.y = item.baseY + Math.sin(this._t * 1.8) * 0.08;
        item.obj.rotation.z = Math.sin(this._t * 1.3) * 0.05;
      } else if (item.type === 'beacon') {
        item.obj.rotation.y += dt * 1.6;
      }
    }
  }

  getRegionIdAt(x, z) {
    let best = 'green_valley';
    let bestScore = Infinity;
    for (const r of REGIONS) {
      const d = Math.hypot(x - r.x, z - r.z);
      if (d <= r.radius && d < bestScore) {
        bestScore = d;
        best = r.id;
      }
    }
    return best;
  }

  getZoneName(x, z) {
    const rid = this.getRegionIdAt(x, z);
    const r = REGIONS.find((reg) => reg.id === rid);
    return r ? r.name : 'Lembah Hijau';
  }

  getNearbyStation(x, z) {
    let best = null;
    let bestDist = Infinity;
    for (const st of WORLD_STATIONS) {
      const d = Math.hypot(st.x - x, st.z - z);
      if (d <= st.radius && d < bestDist) {
        bestDist = d;
        best = { ...st, distance: d };
      }
    }
    return best;
  }

  getStations() {
    return WORLD_STATIONS;
  }

  getObstacles() {
    return this.obstacles;
  }

  getStats() {
    let visible = 0;
    let built = 0;
    for (const c of this.chunks.values()) {
      if (c.built) built += 1;
      if (c.visible) visible += 1;
    }
    return { visible, built, total: this.chunks.size };
  }
}
