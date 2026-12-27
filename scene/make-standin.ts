/**
 * STAND-IN ARTWORK. Two ribbons that trace a "g" and an "s", modelled by eye on the
 * old Spline scene. Delete scene/models/standin-*.glb once the real export is in place.
 *
 *   npm run standin                       writes scene/models/standin-g.glb and standin-s.glb
 *   ... -- --out <dir> --extra 10         also writes 10 more ribbons, for tools/bench.ts
 */
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { Document, NodeIO } from '@gltf-transform/core';

type Vec3 = [number, number, number];

const { values: args } = parseArgs({
  options: {
    out: { type: 'string', default: 'scene/models' },
    extra: { type: 'string', default: '0' },
  },
});

const RINGS = 220;
const CAP_RINGS = 7;
const STEPS_PER_BAND = 3;

const add = (a: Vec3, b: Vec3, s = 1): Vec3 => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const scale = (a: Vec3, s: number): Vec3 => [a[0] * s, a[1] * s, a[2] * s];
const unit = (a: Vec3) => scale(a, 1 / Math.hypot(...a));
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0],
];

function catmullRom(points: Vec3[], t: number): Vec3 {
  const f = Math.min(t, 0.99999) * (points.length - 1);
  const i = Math.floor(f), u = f - i;
  const p = (k: number) => points[Math.max(0, Math.min(points.length - 1, k))];
  const [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
  return [0, 1, 2].map((x) =>
    0.5 * (2 * b[x] + (c[x] - a[x]) * u + (2 * a[x] - 5 * b[x] + 4 * c[x] - d[x]) * u * u +
      (3 * b[x] - a[x] - 3 * c[x] + d[x]) * u * u * u)) as Vec3;
}

/** Points at even distances along the curve. */
function evenly(points: Vec3[], count: number): Vec3[] {
  const fine = Array.from({ length: 2001 }, (_, i) => catmullRom(points, i / 2000));
  const along = [0];
  for (let i = 1; i < fine.length; i++) {
    along.push(along[i - 1] + Math.hypot(...add(fine[i], fine[i - 1], -1)));
  }
  let j = 0;
  const spaced = Array.from({ length: count }, (_, i) => {
    const want = (along.at(-1)! * i) / (count - 1);
    while (j < along.length - 2 && along[j + 1] < want) j++;
    const u = (want - along[j]) / (along[j + 1] - along[j] || 1);
    return add(fine[j], add(fine[j + 1], fine[j], -1), u);
  });
  // Relax tight bends, so the tube does not pinch on the inside.
  for (let pass = 0; pass < 90; pass++) {
    for (let i = 1; i < count - 1; i++) {
      spaced[i] = add(scale(spaced[i], 0.5), add(spaced[i - 1], spaced[i + 1]), 0.25);
    }
  }
  return spaced;
}

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
const hex = (h: string): Vec3 =>
  [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as Vec3;

/** Each band runs the length of the ribbon and shifts between its colours on the way. */
function bandColor(stops: string[], t: number): Vec3 {
  const f = Math.min(t, 0.9999) * (stops.length - 1);
  const a = hex(stops[Math.floor(f)]), b = hex(stops[Math.ceil(f)] ?? stops[0]);
  const u = f - Math.floor(f);
  return a.map((v, x) => toLinear(v + (b[x] - v) * u)) as Vec3;
}

interface Ribbon { name: string; path: Vec3[]; radius: number; twist: number; bands: string[][] }

async function write(ribbon: Ribbon) {
  const { path, radius, bands, twist } = ribbon;
  const centre = evenly(path, RINGS);
  const tangents = centre.map((_, i) =>
    unit(add(centre[Math.min(i + 1, RINGS - 1)], centre[Math.max(i - 1, 0)], -1)));

  // Carry one frame along the curve so the bands never flip.
  const sides: Vec3[] = [unit(cross(tangents[0], [0, 0, 1]))];
  for (let i = 1; i < RINGS; i++) {
    const prev = sides[i - 1];
    sides.push(unit(add(prev, tangents[i], -dot(prev, tangents[i]))));
  }

  // Rounded ends: extra rings that shrink to a point.
  const rings: { at: number; push: number; r: number }[] = [];
  for (let c = 0; c < CAP_RINGS; c++) {
    const a = (c / CAP_RINGS) * (Math.PI / 2);
    rings.push({ at: 0, push: -Math.cos(a), r: Math.max(0.002, Math.sin(a)) });
  }
  for (let i = 0; i < RINGS; i++) rings.push({ at: i, push: 0, r: 1 });
  for (let c = CAP_RINGS - 1; c >= 0; c--) {
    const a = (c / CAP_RINGS) * (Math.PI / 2);
    rings.push({ at: RINGS - 1, push: Math.cos(a), r: Math.max(0.002, Math.sin(a)) });
  }

  const perRing = bands.length * (STEPS_PER_BAND + 1);
  const position: number[] = [], normal: number[] = [], color: number[] = [], uv: number[] = [];
  const index: number[] = [];
  rings.forEach(({ at, push, r }, ringNo) => {
    const t = at / (RINGS - 1);
    const side = sides[at], up = cross(tangents[at], side);
    bands.forEach((stops, b) => {
      const rgb = bandColor(stops, t);
      for (let s = 0; s <= STEPS_PER_BAND; s++) {
        const angle = ((b + s / STEPS_PER_BAND) / bands.length) * Math.PI * 2 + t * twist;
        const out = add(scale(side, Math.cos(angle)), up, Math.sin(angle));
        const p = add(add(centre[at], out, radius * r), tangents[at], radius * push);
        position.push(...p);
        normal.push(...unit(add(scale(out, r), tangents[at], push)));
        color.push(...rgb);
        uv.push(t, angle);
        if (s < STEPS_PER_BAND && ringNo < rings.length - 1) {
          const i = position.length / 3 - 1;
          index.push(i, i + 1, i + perRing, i + 1, i + 1 + perRing, i + perRing);
        }
      }
    });
  });

  const doc = new Document();
  const buffer = doc.createBuffer();
  const accessor = (type: 'VEC2' | 'VEC3' | 'SCALAR', data: Float32Array<ArrayBuffer> | Uint16Array<ArrayBuffer>) =>
    doc.createAccessor().setType(type).setArray(data).setBuffer(buffer);
  const primitive = doc.createPrimitive()
    .setAttribute('POSITION', accessor('VEC3', Float32Array.from(position)))
    .setAttribute('NORMAL', accessor('VEC3', Float32Array.from(normal)))
    .setAttribute('COLOR_0', accessor('VEC3', Float32Array.from(color)))
    .setAttribute('TEXCOORD_0', accessor('VEC2', Float32Array.from(uv)))
    .setIndices(accessor('SCALAR', Uint16Array.from(index)));
  const node = doc.createNode(ribbon.name)
    .setMesh(doc.createMesh(ribbon.name).addPrimitive(primitive))
    .setExtras({ revealAlongU: true });
  doc.createScene().addChild(node);
  mkdirSync(args.out, { recursive: true });
  await new NodeIO().write(join(args.out, `${ribbon.name}.glb`), doc);
}

const G: Ribbon = {
  name: 'standin-g',
  radius: 0.34,
  twist: 2.2,
  path: [
    [0.75, 1.75, 0], [-0.1, 1.85, 0.1], [-1.0, 1.4, 0.1], [-1.3, 0.55, 0], [-0.85, -0.05, -0.1],
    [-0.05, 0.25, -0.1], [0.6, 1.0, 0.1], [1.05, 1.35, 0.45], [1.15, 0.8, 0.65], [0.95, -0.2, 0.6],
    [0.65, -1.3, 0.45], [0.05, -2.15, 0.2], [-0.7, -2.3, -0.1], [-0.95, -1.7, -0.35],
    [-0.35, -0.95, -0.5], [0.7, -0.35, -0.6], [1.6, 0.15, -0.6],
  ],
  bands: [
    ['#ff0014', '#ff0014', '#e8003a'], ['#ff2e6e', '#ff4f86', '#ff2e6e'],
    ['#c42a5c', '#8a5fa8', '#b04a90'], ['#7a62b0', '#c04f86', '#00b89c'],
    ['#ff9aa8', '#ffb3bd', '#c9a6d8'], ['#d61a4c', '#ff2e6e', '#7a62b0'],
    ['#ff5a78', '#a65a9c', '#ff0014'],
  ],
};

const S: Ribbon = {
  name: 'standin-s',
  radius: 0.34,
  twist: -2.6,
  path: [
    [2.75, 0.75, -0.35], [3.2, 1.45, -0.2], [2.75, 2.1, 0], [2.0, 1.95, 0.15], [1.75, 1.2, 0.25],
    [2.25, 0.35, 0.3], [3.0, -0.4, 0.25], [3.4, -1.3, 0.1], [2.95, -2.15, 0], [2.1, -2.3, 0],
    [1.5, -1.75, 0.05], [1.65, -1.0, 0.1],
  ],
  bands: [
    ['#00c9a7', '#00d1ae', '#00b894'], ['#ffb199', '#ffc27a', '#ff9d9d'],
    ['#ff7fb0', '#c79ad6', '#ff5a8c'], ['#8e7cc3', '#a08ad0', '#8a5fa8'],
    ['#00a58e', '#0a9a90', '#00c9a7'], ['#f7a8d0', '#ff2e6e', '#d8b4e8'],
    ['#19d3b5', '#ff9a86', '#00b89c'],
  ],
};

await write(G);
await write(S);

for (let i = 0; i < Number(args.extra); i++) {
  const a = (i / Number(args.extra)) * Math.PI * 2;
  const [cx, cy] = [1 + Math.cos(a) * 3, Math.sin(a) * 2.6];
  const path = Array.from({ length: 9 }, (_, k): Vec3 => {
    const b = (k / 8) * Math.PI * 1.7 + a;
    return [cx + Math.cos(b) * 0.7, cy + Math.sin(b) * 0.7, k * 0.08 - 1];
  });
  await write({ ...(i % 2 ? G : S), name: `extra-${String(i).padStart(2, '0')}`, path, radius: 0.22 });
}
