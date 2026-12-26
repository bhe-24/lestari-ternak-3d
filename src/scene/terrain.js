// Sistem elevasi bukit 3D yang bisa didaki (smooth cosine hills + flat-zone masks).
// Digunakan oleh FarmScene, WorldChunks, karakter Peternak, dan seluruh NPC 3D.

import { getWaterCarveOffset } from './river.js';

export const TERRAIN_HILLS = [
  { id: 'bukit_berangin', name: 'Bukit Berangin', x: 0.0, z: -29.0, radius: 16.0, height: 3.4 },
  { id: 'bukit_pandang', name: 'Bukit Pandang', x: 18.0, z: -14.0, radius: 9.2, height: 2.3 },
  { id: 'bukit_bunga', name: 'Bukit Taman Bunga', x: 10.0, z: 38.0, radius: 13.5, height: 2.1 },
  { id: 'bukit_emas', name: 'Perbukitan Hutan Emas', x: 37.0, z: 29.0, radius: 13.5, height: 2.5 },
  { id: 'bukit_salju', name: 'Puncak Lembah Salju', x: -36.0, z: -34.0, radius: 14.5, height: 3.1 },
  { id: 'bukit_desa', name: 'Bukit Barat Desa', x: -28.0, z: 12.0, radius: 9.5, height: 1.9 }
];

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(0.0001, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// Signed distance from point (x, z) to axis-aligned rectangle (negative = inside)
function rectDist(x, z, minX, maxX, minZ, maxZ) {
  const dx = Math.max(minX - x, 0, x - maxX);
  const dz = Math.max(minZ - z, 0, z - maxZ);
  return Math.hypot(dx, dz);
}

export function getTerrainHeight(x, z) {
  let raw = 0;
  for (let i = 0; i < TERRAIN_HILLS.length; i++) {
    const h = TERRAIN_HILLS[i];
    const d = Math.hypot(x - h.x, z - h.z);
    if (d < h.radius) {
      raw += h.height * 0.5 * (1 + Math.cos((Math.PI * d) / h.radius));
    }
  }

  let hillY = 0;
  if (raw > 0.0005) {
    // 1. Core farm flat mask (8 kandang, 6 petak lahan, sungai, jembatan, Rumah Olah)
    const farmDist = rectDist(x, z, -17.5, 16.5, -12.5, 16.5);
    let mask = smoothstep(0.0, 3.5, farmDist);

    // 2. Blue Lake flat mask (34, -30)
    const lakeDist = Math.hypot(x - 34, z + 30);
    mask *= smoothstep(10.5, 13.5, lakeDist);

    // 3. Harbor Ocean flat mask (x > 40, |z| < 18)
    const harborDist = rectDist(x, z, 40.0, 80.0, -18.0, 18.0);
    mask *= smoothstep(0.0, 3.0, harborDist);

    hillY = raw * mask;
  }

  const carve = getWaterCarveOffset(x, z);
  return carve < 0 ? Math.min(hillY, 0) + carve : hillY;
}

export function getTerrainSlope(x, z, dirX = 0, dirZ = 0) {
  const len = Math.hypot(dirX, dirZ);
  if (len < 0.001) return 0;
  const nx = dirX / len;
  const nz = dirZ / len;
  const step = 0.6;
  return (getTerrainHeight(x + nx * step, z + nz * step) - getTerrainHeight(x, z)) / step;
}
