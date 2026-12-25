import * as THREE from 'three';

// Tata letak kandang, lahan pertanian, & Rumah Olah (dipakai FarmScene dan WorldChunks agar bebas tumpang tindih).
const V = (x, z) => new THREE.Vector3(x, 0, z);
const pt = (sx, sz, lx, lz) => ({ stand: V(sx, sz), look: V(lx, lz) });

// 6 petak lahan pertanian 3D (terletak di sebelah barat kandang ayam, teras rapi 2×3)
export const FARM_PLOTS = [
  { id: 'plot-0', x: -14.4, z: 1.4 },
  { id: 'plot-1', x: -12.4, z: 1.4 },
  { id: 'plot-2', x: -14.4, z: 3.2 },
  { id: 'plot-3', x: -12.4, z: 3.2 },
  { id: 'plot-4', x: -14.4, z: 5.0 },
  { id: 'plot-5', x: -12.4, z: 5.0 }
];

// Rumah Olah (Artisan Workshop) di timur lumbung utama
export const WORKSHOP_POS = { x: 4.4, z: -7.8, radius: 2.8 };

// Kandang baru Fase 2 (pagar, alas tanah, palung pakan & air dibangun otomatis oleh FarmScene).
export const NEW_PENS = [
  {
    species: 'kambing', cx: -5.6, cz: 11.8, w: 5.8, d: 5.6, gate: 'back', gw: 3.0, ground: 0x7fae52,
    troughs: [{ x: -7.0, z: 13.4, len: 1.3, water: false }, { x: -4.2, z: 13.4, len: 1.3, water: true }]
  },
  {
    species: 'domba', cx: 0.6, cz: 11.8, w: 5.8, d: 5.6, gate: 'back', gw: 3.0, ground: 0x76b152,
    troughs: [{ x: -0.8, z: 13.4, len: 1.3, water: false }, { x: 2.0, z: 13.4, len: 1.3, water: true }]
  },
  {
    species: 'kuda', cx: 7.0, cz: 11.8, w: 6.0, d: 5.6, gate: 'back', gw: 3.0, ground: 0x80ab55,
    troughs: [{ x: 5.6, z: 13.4, len: 1.5, water: false }, { x: 8.4, z: 13.4, len: 1.5, water: true }]
  },
  {
    species: 'kelinci', cx: -9.2, cz: -6.6, w: 4.6, d: 4.4, gate: 'front', gw: 2.4, ground: 0x8fbb62,
    troughs: [{ x: -10.2, z: -8.1, len: 1.0, water: false }, { x: -8.2, z: -8.1, len: 1.0, water: true }]
  },
  {
    species: 'bebek', cx: 8.6, cz: -9.6, w: 5.4, d: 4.2, gate: 'front', gw: 2.4, ground: 0x8bb45e,
    troughs: [{ x: 7.2, z: -11.0, len: 1.2, water: false }],
    pond: { x: 9.9, z: -9.7, r: 1.0 }
  }
];

// Area jelajah otonom tiap spesies + titik makan/minum (stand = tempat berdiri, look = arah pandang).
export const ZONES = {
  ayam: { center: V(-6.2, 2.2), rx: 3.1, rz: 2.8, feed: pt(-4.2, 1.3, -4.2, 0.4), water: pt(-8.2, 4.4, -8.2, 5.2) },
  sapi: { center: V(1.5, 3.0), rx: 3.6, rz: 2.6, feed: pt(0.4, 1.9, 0.4, 1.0), water: pt(3.7, 2.2, 3.7, 1.3) },
  kerbau: { center: V(8.0, -2.0), rx: 3.2, rz: 2.8, feed: pt(6.3, -0.7, 6.3, 0.2), water: pt(8.8, 0.95, 8.8, -0.5) },
  kambing: { center: V(-5.6, 11.8), rx: 2.9, rz: 2.8, feed: pt(-7.0, 12.5, -7.0, 13.4), water: pt(-4.2, 12.5, -4.2, 13.4) },
  domba: { center: V(0.6, 11.8), rx: 2.9, rz: 2.8, feed: pt(-0.8, 12.5, -0.8, 13.4), water: pt(2.0, 12.5, 2.0, 13.4) },
  kuda: { center: V(7.0, 11.8), rx: 3.0, rz: 2.8, feed: pt(5.6, 12.5, 5.6, 13.4), water: pt(8.4, 12.5, 8.4, 13.4) },
  kelinci: { center: V(-9.2, -6.6), rx: 2.3, rz: 2.2, feed: pt(-10.2, -7.2, -10.2, -8.1), water: pt(-8.2, -7.2, -8.2, -8.1) },
  bebek: { center: V(8.6, -9.6), rx: 2.7, rz: 2.1, feed: pt(7.2, -10.1, 7.2, -11.0), water: pt(9.9, -8.7, 9.9, -9.7) }
};

// Persegi kandang, lahan pertanian, & Rumah Olah (untuk mengecualikan rumput & sebaran pohon/bunga).
export const PEN_RECTS = [
  { cx: -6.2, cz: 2.2, w: 7.6, d: 7.0 },     // kandang ayam
  { cx: -13.4, cz: 3.2, w: 5.4, d: 6.4 },    // teras lahan pertanian 2x3
  { cx: 4.4, cz: -7.8, w: 3.2, d: 3.0 },     // rumah olah
  ...NEW_PENS.map((p) => ({ cx: p.cx, cz: p.cz, w: p.w, d: p.d }))
];

export function inPenRect(x, z, margin = 0.6) {
  return PEN_RECTS.some((r) => Math.abs(x - r.cx) < r.w / 2 + margin && Math.abs(z - r.cz) < r.d / 2 + margin);
}
