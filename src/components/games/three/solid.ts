import { BufferAttribute, BufferGeometry } from 'three';

/** A cone with round ends, in the plane of symmetry or beside it. Living shapes are blended from these. */
export interface Limb { from: readonly [number, number, number]; to: readonly [number, number, number]; r1: number; r2: number; /** How softly it flows into the rest. */ blend?: number }

/** Distance from a point to one limb. */
function distance(x: number, y: number, z: number, limb: Limb): number {
  const [ax, ay, az] = limb.from, [bx, by, bz] = limb.to, dx = bx - ax, dy = by - ay, dz = bz - az;
  const share = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz || 1)));
  return Math.hypot(x - ax - dx * share, y - ay - dy * share, z - az - dz * share) - limb.r1 - (limb.r2 - limb.r1) * share;
}
/** Everything together, melted at the joins. The shape is the same on both sides, so z is folded over. */
export function field(limbs: readonly Limb[]) {
  return (x: number, y: number, z: number) => {
    let result = 9;
    const side = Math.abs(z);
    for (const limb of limbs) {
      const next = distance(x, y, side, limb), soft = limb.blend ?? .06, mix = Math.max(0, Math.min(1, .5 + .5 * (result - next) / soft));
      result = result * (1 - mix) + next * mix - soft * mix * (1 - mix);
    }
    return result;
  };
}

/** Turns a distance field into a smooth mesh (surface nets). Half the work is mirrored. */
export function meshFrom(shape: (x: number, y: number, z: number) => number, low: readonly [number, number, number], high: readonly [number, number, number], step: number): BufferGeometry {
  const nx = Math.ceil((high[0] - low[0]) / step) + 1, ny = Math.ceil((high[1] - low[1]) / step) + 1, half = Math.ceil(high[2] / step), nz = half * 2 + 1;
  const values = new Float32Array(nx * ny * nz), at = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  for (let k = 0; k <= half; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const value = shape(low[0] + i * step, low[1] + j * step, k * step);
    values[at(i, j, half + k)] = value; values[at(i, j, half - k)] = value;
  }
  const points: number[] = [], index = new Int32Array(nx * ny * nz).fill(-1), faces: number[] = [];
  const corner = [0, 1, nx, nx + 1, nx * ny, nx * ny + 1, nx * ny + nx, nx * ny + nx + 1];
  const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]] as const;
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const cell = at(i, j, k);
    let inside = 0;
    for (let c = 0; c < 8; c++) if (values[cell + corner[c]!]! < 0) inside++;
    if (!inside || inside === 8) continue;
    let x = 0, y = 0, z = 0, crossings = 0;
    for (const [a, b] of edges) {
      const va = values[cell + corner[a]!]!, vb = values[cell + corner[b]!]!;
      if (va < 0 === vb < 0) continue;
      const share = va / (va - vb), mix = (bit: number) => (a >> bit & 1) * (1 - share) + (b >> bit & 1) * share;
      x += mix(0); y += mix(1); z += mix(2); crossings++;
    }
    index[cell] = points.length / 3;
    points.push(low[0] + (i + x / crossings) * step, low[1] + (j + y / crossings) * step, (k - half + z / crossings) * step);
  }
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) faces.push(a, c, b, a, d, c); else faces.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const cell = at(i, j, k), here = values[cell]! < 0, X = 1, Y = nx, Z = nx * ny;
    if (here !== values[cell + X]! < 0) quad(index[cell - Y - Z]!, index[cell - Z]!, index[cell]!, index[cell - Y]!, !here);
    if (here !== values[cell + Y]! < 0) quad(index[cell - X - Z]!, index[cell - X]!, index[cell]!, index[cell - Z]!, !here);
    if (here !== values[cell + Z]! < 0) quad(index[cell - X - Y]!, index[cell - Y]!, index[cell]!, index[cell - X]!, !here);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(points), 3));
  geometry.setIndex(faces); geometry.computeVertexNormals();
  return geometry;
}
