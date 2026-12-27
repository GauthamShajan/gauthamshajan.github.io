/**
 * Packs every .glb in scene/models into one small file the page draws in a single call.
 *
 *   npm run scene
 *
 * Options (used by tools/bench.ts): --models <dir> --out <file>
 */
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { parseArgs } from 'node:util';
import { gzipSync } from 'node:zlib';
import { NodeIO, Primitive } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptSimplifier } from 'meshoptimizer';
import { MAGIC, MAX_OBJECTS, POSITION_SCALE, TRIANGLE_BUDGET } from './format.ts';

interface Part {
  name: string;
  positions: Float32Array;
  normals: Float32Array;
  colors: Float32Array;
  /** 0..1 per vertex: when it appears as the scene draws itself on. */
  reveal: Float32Array;
  indices: Uint32Array;
}

const { values: args } = parseArgs({
  options: {
    models: { type: 'string', default: 'scene/models' },
    out: { type: 'string', default: 'public/scene.bin' },
  },
});

const linearToSrgb = (c: number) =>
  c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;

/** Applies a column-major 4x4 matrix. w = 0 for directions. */
function transform(m: ArrayLike<number>, v: number[], w: 0 | 1): [number, number, number] {
  const [x, y, z] = v;
  return [
    m[0] * x + m[4] * y + m[8] * z + m[12] * w,
    m[1] * x + m[5] * y + m[9] * z + m[13] * w,
    m[2] * x + m[6] * y + m[10] * z + m[14] * w,
  ];
}

function normalize(v: [number, number, number]): [number, number, number] {
  const l = Math.hypot(...v) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}

const cross = (a: number[], b: number[]): [number, number, number] => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

/** Light on a surface facing `n`: a multiplier, then a pink-white edge glow to add. */
function light(n: number[]): [number, number, number, number] {
  const facing = 0.5 + 0.5 * (n[0] * -0.41 + n[1] * 0.74 + n[2] * 0.53);
  const glow = (1 - Math.max(n[2], 0)) ** 3 * facing * 0.45;
  return [0.62 + 0.46 * facing, glow, glow * 0.82, glow * 0.9];
}

/** Normals need the inverse transpose, which is the cofactor matrix up to scale. */
function normalMatrix(m: ArrayLike<number>): number[] {
  const c0 = [m[0], m[1], m[2]], c1 = [m[4], m[5], m[6]], c2 = [m[8], m[9], m[10]];
  const [a, b, c] = [cross(c1, c2), cross(c2, c0), cross(c0, c1)];
  return [...a, 0, ...b, 0, ...c, 0, 0, 0, 0, 1];
}

function computeNormals(positions: Float32Array, indices: Uint32Array): Float32Array {
  const out = new Float32Array(positions.length);
  const at = (i: number) => [positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2]];
  for (let t = 0; t < indices.length; t += 3) {
    const [i, j, k] = [indices[t], indices[t + 1], indices[t + 2]];
    const a = at(i), b = at(j), c = at(k);
    const n = cross(b.map((v, x) => v - a[x]), c.map((v, x) => v - a[x]));
    for (const v of [i, j, k]) for (let x = 0; x < 3; x++) out[v * 3 + x] += n[x];
  }
  for (let v = 0; v < out.length; v += 3) out.set(normalize([out[v], out[v + 1], out[v + 2]]), v);
  return out;
}

async function readParts(dir: string): Promise<Part[]> {
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const parts: Part[] = [];

  for (const file of readdirSync(dir).filter((f) => f.endsWith('.glb')).sort()) {
    const doc = await io.read(join(dir, file));
    for (const node of doc.getRoot().listNodes()) {
      const mesh = node.getMesh();
      if (!mesh) continue;
      const world = node.getWorldMatrix();
      const forNormals = normalMatrix(world);
      const mirrored =
        world[0] * forNormals[0] + world[1] * forNormals[1] + world[2] * forNormals[2] < 0;

      const merged = { positions: [] as number[], normals: [] as number[], colors: [] as number[], reveal: [] as number[], indices: [] as number[] };
      for (const prim of mesh.listPrimitives()) {
        const name = `${file} / ${node.getName() || mesh.getName() || 'unnamed'}`;
        if (prim.getMode() !== Primitive.Mode.TRIANGLES) {
          console.warn(`  skipped a non-triangle part in ${name}`);
          continue;
        }
        const position = prim.getAttribute('POSITION');
        if (!position) continue;
        const count = position.getCount();
        const base = merged.positions.length / 3;
        const local = new Float32Array(count * 3);
        for (let v = 0; v < count; v++) local.set(position.getElement(v, []), v * 3);
        const index = prim.getIndices();
        const indices = Uint32Array.from({ length: index?.getCount() ?? count }, (_, i) => index?.getScalar(i) ?? i);
        const normal = prim.getAttribute('NORMAL');
        const computed = normal ? null : computeNormals(local, indices);
        const color = prim.getAttribute('COLOR_0');
        const uv = prim.getAttribute('TEXCOORD_0');
        const usesUv = Boolean(uv && node.getExtras().revealAlongU);
        const material = prim.getMaterial();
        const tint = material?.getBaseColorFactor() ?? [1, 1, 1, 1];
        if (material?.getBaseColorTexture()) {
          console.warn(`  ${name} has an image texture. Only plain and vertex colours are used.`);
        }

        for (let v = 0; v < count; v++) {
          merged.positions.push(...transform(world, [...local.subarray(v * 3, v * 3 + 3)], 1));
          const n = normal ? normal.getElement(v, []) : [...computed!.subarray(v * 3, v * 3 + 3)];
          const turned = normalize(transform(forNormals, n, 0));
          merged.normals.push(...(mirrored ? turned.map((x) => -x) : turned));
          const c = color ? color.getElement(v, []) : [1, 1, 1];
          const lit = node.getExtras().shaded ? [1, 0, 0, 0] : light(turned);
          for (let x = 0; x < 3; x++) {
            merged.colors.push(Math.min(1, linearToSrgb(Math.min(1, c[x] * tint[x])) * lit[0] + lit[x + 1]));
          }
          merged.reveal.push(usesUv ? uv!.getElement(v, [])[0] : -1);
        }
        for (let t = 0; t < indices.length; t += 3) {
          const [a, b, c] = [indices[t], indices[t + 1], indices[t + 2]];
          merged.indices.push(base + a, base + (mirrored ? c : b), base + (mirrored ? b : c));
        }
      }
      if (merged.indices.length === 0) continue;
      parts.push({
        name: node.getName() || file,
        positions: Float32Array.from(merged.positions),
        normals: Float32Array.from(merged.normals),
        colors: Float32Array.from(merged.colors),
        reveal: Float32Array.from(merged.reveal),
        indices: Uint32Array.from(merged.indices),
      });
    }
  }
  return parts;
}

/** Fits the whole scene in a box one unit tall or wide, centred on the origin. */
function fitToUnit(parts: Part[]) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const { positions } of parts) {
    for (let i = 0; i < positions.length; i++) {
      min[i % 3] = Math.min(min[i % 3], positions[i]);
      max[i % 3] = Math.max(max[i % 3], positions[i]);
    }
  }
  const scale = 2 / Math.max(max[0] - min[0], max[1] - min[1], max[2] - min[2]);
  for (const { positions } of parts) {
    for (let i = 0; i < positions.length; i++) {
      positions[i] = (positions[i] - (min[i % 3] + max[i % 3]) / 2) * scale;
    }
  }
}

/** Splits the budget by object size. What small objects leave unused goes to the others. */
function shareBudget(parts: Part[]): number[] {
  const sizes = parts.map(({ positions }) => {
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    positions.forEach((v, i) => {
      min[i % 3] = Math.min(min[i % 3], v);
      max[i % 3] = Math.max(max[i % 3], v);
    });
    return Math.hypot(max[0] - min[0], max[1] - min[1], max[2] - min[2]);
  });
  const share = parts.map(() => 0);
  let open = parts.map((_, i) => i);
  let left = TRIANGLE_BUDGET;
  while (open.length > 0) {
    const total = open.reduce((n, i) => n + sizes[i], 0);
    const settled = open.filter((i) => parts[i].indices.length / 3 <= (left * sizes[i]) / total);
    if (settled.length === 0) {
      for (const i of open) share[i] = (left * sizes[i]) / total;
      break;
    }
    for (const i of settled) {
      share[i] = parts[i].indices.length / 3;
      left -= share[i];
    }
    open = open.filter((i) => !settled.includes(i));
  }
  return share;
}

function simplify(part: Part, targetTriangles: number): Uint32Array {
  if (part.indices.length / 3 <= targetTriangles) return part.indices;
  const count = part.positions.length / 3;
  const attributes = new Float32Array(count * 6);
  for (let v = 0; v < count; v++) {
    attributes.set(part.normals.subarray(v * 3, v * 3 + 3), v * 6);
    attributes.set(part.colors.subarray(v * 3, v * 3 + 3), v * 6 + 3);
  }
  const target = Math.floor(targetTriangles) * 3;
  let [indices] = MeshoptSimplifier.simplifyWithAttributes(
    part.indices, part.positions, 3, attributes, 6, [0.5, 0.5, 0.5, 0.3, 0.3, 0.3], null, target, 1,
  );
  if (indices.length > target * 1.02) {
    [indices] = MeshoptSimplifier.simplifySloppy(part.indices, part.positions, 3, null, target, 1);
  }
  return indices;
}

/** Orders triangles by when they should appear, so drawing fewer indices draws the object on. */
function orderByReveal(part: Part, indices: Uint32Array) {
  let low = Infinity, high = -Infinity;
  for (let v = 1; v < part.positions.length; v += 3) {
    low = Math.min(low, part.positions[v]);
    high = Math.max(high, part.positions[v]);
  }
  const when = (v: number) =>
    part.reveal[v] >= 0 ? part.reveal[v] : (part.positions[v * 3 + 1] - low) / (high - low || 1);
  return Array.from({ length: indices.length / 3 }, (_, t) => {
    const tri = [indices[t * 3], indices[t * 3 + 1], indices[t * 3 + 2]];
    return { tri, at: Math.min(...tri.map(when)) };
  });
}

/** Stores each value as the difference from the one before it, which gzip packs far better. */
function delta<T extends Int16Array | Int8Array | Uint8Array | Uint16Array>(values: T): T {
  for (let i = values.length - 1; i > 0; i--) values[i] -= values[i - 1];
  return values;
}

await MeshoptSimplifier.ready;
const parts = await readParts(args.models);
if (parts.length === 0) throw new Error(`No meshes found in ${args.models}`);
if (parts.length > MAX_OBJECTS) {
  throw new Error(`${parts.length} objects, but the limit is ${MAX_OBJECTS}. Join some in Spline or raise MAX_OBJECTS.`);
}
fitToUnit(parts);

const before = parts.reduce((n, p) => n + p.indices.length / 3, 0);
const allowance = shareBudget(parts);

const triangles: { tri: number[]; at: number }[] = [];
const vertices: { part: number; v: number }[] = [];
const pivots = new Float32Array(parts.length * 3);
parts.forEach((part, id) => {
  const kept = orderByReveal(part, simplify(part, allowance[id]));
  const renumbered = new Map<number, number>();
  kept.sort((a, b) => a.at - b.at);
  for (const { tri, at } of kept) {
    const mapped = tri.map((v) => {
      let next = renumbered.get(v);
      if (next === undefined) {
        next = vertices.length;
        renumbered.set(v, next);
        vertices.push({ part: id, v });
      }
      return next;
    });
    triangles.push({ tri: mapped, at });
  }
  for (let x = 0; x < 3; x++) {
    let lo = Infinity, hi = -Infinity;
    for (let i = x; i < part.positions.length; i += 3) {
      lo = Math.min(lo, part.positions[i]);
      hi = Math.max(hi, part.positions[i]);
    }
    pivots[id * 3 + x] = (lo + hi) / 2;
  }
});
triangles.sort((a, b) => a.at - b.at);

const V = vertices.length;
if (V > 65_535) throw new Error(`${V} vertices after simplifying; lower TRIANGLE_BUDGET.`);
const positions = new Int16Array(V * 3);
const normals = new Int8Array(V * 3);
const colors = new Uint8Array(V * 3);
const ids = new Uint8Array(V);
vertices.forEach(({ part, v }, i) => {
  ids[i] = part;
  for (let x = 0; x < 3; x++) {
    positions[x * V + i] = Math.round(parts[part].positions[v * 3 + x] * POSITION_SCALE);
    normals[x * V + i] = Math.round(parts[part].normals[v * 3 + x] * 127);
    colors[x * V + i] = Math.round(parts[part].colors[v * 3 + x] * 255);
  }
});
const indices = Uint16Array.from(triangles.flatMap((t) => t.tri));

const raw = Buffer.concat(
  [
    Uint32Array.of(MAGIC, parts.length, V, indices.length),
    pivots, delta(positions), delta(normals), delta(colors), ids, delta(indices),
  ].map((a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength)),
);
const packed = gzipSync(raw, { level: 9 });
mkdirSync(dirname(args.out), { recursive: true });
writeFileSync(args.out, packed);

console.log(
  `scene: ${parts.length} objects, ${before} triangles in, ${triangles.length} out ` +
    `(budget ${TRIANGLE_BUDGET}), ${V} vertices, ${(packed.length / 1024).toFixed(0)} KB`,
);
