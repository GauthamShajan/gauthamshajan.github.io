/**
 * Draws scene.bin. The whole scene is one vertex buffer and one draw call, so the cost
 * of a frame depends on the triangle budget and the pixel cap, not on how many objects
 * there are. Nothing is drawn while the scene is still, off screen or in a hidden tab.
 */
import { MAGIC, MAX_OBJECTS, POSITION_SCALE } from '../scene/format.ts';

/** Most pixels the canvas may have, whatever the screen's density. */
const PIXEL_CAP = 1_200_000;
/** How far resolution may drop while moving, as a share of the still picture. */
const MIN_QUALITY = 0.5;
const SLOW_FRAME_MS = 22;
/** At the lowest resolution, frames slower than this end the movement for good. */
const HOPELESS_FRAME_MS = 40;
const FRAMES_PER_CHECK = 20;
const DRAW_ON_MS = 1700;

const VERTEX = `#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec4 colorAndId;
uniform mat3 uTurn[${MAX_OBJECTS}];
uniform vec3 uPivot[${MAX_OBJECTS}];
uniform mat3 uView;
uniform vec3 uLens;
out mediump float vSheen;
out mediump vec3 vColor;
void main() {
  int id = int(colorAndId.w);
  vec3 world = uTurn[id] * (position / ${POSITION_SCALE}.0 - uPivot[id]) + uPivot[id];
  vec3 p = uView * world;
  float depth = uLens.z - p.z;
  // Near plane at 3, far plane at 7.
  gl_Position = vec4(p.xy * uLens.xy * uLens.z, 2.5 * depth - 10.5, depth);
  // The colours already hold the light of the resting pose. Turning only adds the difference.
  vec3 n = normalize(normal);
  vec3 turned = uView * (uTurn[id] * n);
  vSheen = dot(turned - n, vec3(-0.41, 0.74, 0.53));
  vColor = colorAndId.rgb / 255.0;
}`;

const FRAGMENT = `#version 300 es
precision mediump float;
in float vSheen;
in vec3 vColor;
out vec4 color;
void main() {
  color = vec4(vColor * (1.0 + 0.25 * vSheen) + max(vSheen, 0.0) * 0.06, 1.0);
}`;

interface SceneData {
  objects: number;
  pivots: Float32Array;
  vertices: ArrayBuffer;
  indices: Uint16Array<ArrayBuffer>;
  halfWidth: number;
  halfHeight: number;
}

const BYTES_PER_VERTEX = 16;

async function load(url: string): Promise<SceneData> {
  const response = await fetch(url);
  if (!response.ok || !response.body) throw new Error(`scene.bin: ${response.status}`);
  const raw = await new Response(
    response.body.pipeThrough(new DecompressionStream('gzip')),
  ).arrayBuffer();

  const [magic, objects, V, I] = new Uint32Array(raw, 0, 4);
  if (magic !== MAGIC) throw new Error('scene.bin is not in the expected format');
  let at = 16;
  const pivots = new Float32Array(raw, at, objects * 3);
  at += pivots.byteLength;
  const positions = new Int16Array(raw, at, V * 3);
  at += positions.byteLength;
  const normals = new Int8Array(raw, at, V * 3);
  at += normals.byteLength;
  const colors = new Uint8Array(raw, at, V * 3);
  at += colors.byteLength;
  const ids = new Uint8Array(raw, at, V);
  at += ids.byteLength;
  const indices = new Uint16Array(raw.slice(at, at + I * 2));

  for (const values of [positions, normals, colors, indices]) {
    for (let i = 1; i < values.length; i++) values[i] += values[i - 1];
  }

  const vertices = new ArrayBuffer(V * BYTES_PER_VERTEX);
  const shorts = new Int16Array(vertices), bytes = new Int8Array(vertices), unsigned = new Uint8Array(vertices);
  let halfWidth = 0, halfHeight = 0;
  for (let v = 0; v < V; v++) {
    const b = v * BYTES_PER_VERTEX;
    for (let x = 0; x < 3; x++) {
      shorts[b / 2 + x] = positions[x * V + v];
      bytes[b + 8 + x] = normals[x * V + v];
      unsigned[b + 12 + x] = colors[x * V + v];
    }
    unsigned[b + 15] = ids[v];
    halfWidth = Math.max(halfWidth, Math.abs(positions[v]));
    halfHeight = Math.max(halfHeight, Math.abs(positions[V + v]));
  }
  return {
    objects, pivots, vertices, indices,
    halfWidth: halfWidth / POSITION_SCALE,
    halfHeight: halfHeight / POSITION_SCALE,
  };
}

function compile(gl: WebGL2RenderingContext): WebGLProgram {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program) ?? 'shader failed to link');
  }
  return program;
}

/** Writes a column-major rotation: yaw around y, then pitch around x. */
function writeTurn(out: Float32Array, at: number, yaw: number, pitch: number) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(pitch), sx = Math.sin(pitch);
  out[at] = cy; out[at + 1] = sx * sy; out[at + 2] = -cx * sy;
  out[at + 3] = 0; out[at + 4] = cx; out[at + 5] = sx;
  out[at + 6] = sy; out[at + 7] = -sx * cy; out[at + 8] = cx * cy;
}

/** Starts the scene on a canvas. Rejects, or calls onLost later, when it cannot be shown. */
export async function startRibbon(canvas: HTMLCanvasElement, url: string, onLost: () => void) {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
    // Without a real GPU the still picture is both faster and better.
    failIfMajorPerformanceCaveat: true,
  });
  if (!gl) throw new Error('WebGL2 is not available');

  const scene = await load(url);
  const program = compile(gl);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, scene.vertices, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, scene.indices, gl.STATIC_DRAW);
  gl.vertexAttribPointer(0, 3, gl.SHORT, false, BYTES_PER_VERTEX, 0);
  gl.vertexAttribPointer(1, 3, gl.BYTE, true, BYTES_PER_VERTEX, 8);
  gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, false, BYTES_PER_VERTEX, 12);
  for (let i = 0; i < 3; i++) gl.enableVertexAttribArray(i);
  gl.enable(gl.DEPTH_TEST);
  gl.uniform3fv(gl.getUniformLocation(program, 'uPivot'), scene.pivots);
  const uTurn = gl.getUniformLocation(program, 'uTurn');
  const uView = gl.getUniformLocation(program, 'uView');
  const uLens = gl.getUniformLocation(program, 'uLens');
  const turns = new Float32Array(scene.objects * 9);
  const view = new Float32Array(9);

  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let frozen = calm.matches;
  let drawnOn = frozen ? 1 : 0;
  let cssWidth = 0, cssHeight = 0;
  let quality = 1;
  let visible = true;
  let frame = 0;
  let last = 0;
  let samples: number[] = [];

  // Where the scene is turned to, and where it is heading.
  let yaw = 0, pitch = 0, pointerYaw = 0, pointerPitch = 0, dragYaw = 0;
  let dragFrom: number | null = null;

  const scrolled = () => Math.min(1, Math.max(0, scrollY / innerHeight));
  const targetYaw = () => pointerYaw + dragYaw + scrolled() * 0.7;
  const targetPitch = () => pointerPitch + scrolled() * 0.25;

  function draw(share: number) {
    if (!gl || cssWidth === 0 || cssHeight === 0) return;
    const density = Math.min(
      devicePixelRatio,
      Math.sqrt(PIXEL_CAP / (cssWidth * cssHeight)),
    ) * share;
    const width = Math.max(1, Math.round(cssWidth * density));
    const height = Math.max(1, Math.round(cssHeight * density));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    }

    const fit = 0.9 * Math.min(cssWidth / scene.halfWidth, cssHeight / scene.halfHeight);
    gl.uniform3f(uLens, fit / cssWidth, fit / cssHeight, 5);
    writeTurn(view, 0, yaw, pitch);
    gl.uniformMatrix3fv(uView, false, view);
    for (let i = 0; i < scene.objects; i++) {
      // Neighbours turn by slightly different amounts, so they read as separate things.
      const own = scene.objects === 1 ? 0 : i % 2 ? 0.35 : -0.35;
      writeTurn(turns, i * 9, yaw * own, pitch * own);
    }
    gl.uniformMatrix3fv(uTurn, false, turns);

    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const eased = 1 - (1 - drawnOn) ** 3;
    const count = Math.floor((scene.indices.length / 3) * eased) * 3;
    gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
  }

  /** Lowers resolution when frames run late, and stops the movement if that is not enough. */
  function watchSpeed(elapsed: number) {
    samples.push(elapsed);
    if (samples.length < FRAMES_PER_CHECK) return;
    const typical = samples.sort((a, b) => a - b)[FRAMES_PER_CHECK / 2];
    samples = [];
    if (typical <= SLOW_FRAME_MS) return;
    if (quality > MIN_QUALITY) quality = Math.max(MIN_QUALITY, quality * 0.75);
    else if (typical > HOPELESS_FRAME_MS) freeze();
  }

  function freeze() {
    frozen = true;
    drawnOn = 1;
    dragFrom = null;
  }

  function tick(now: number) {
    frame = 0;
    const elapsed = last ? now - last : 16;
    if (last) watchSpeed(elapsed);
    last = now;
    const step = Math.min(elapsed, 50);

    if (!frozen) {
      drawnOn = Math.min(1, drawnOn + step / DRAW_ON_MS);
      if (dragFrom === null) dragYaw *= Math.exp(-step * 0.003);
      const follow = 1 - Math.exp(-step * 0.007);
      yaw += (targetYaw() - yaw) * follow;
      pitch += (targetPitch() - pitch) * follow;
    }

    const moving = !frozen && (drawnOn < 1 || dragFrom !== null || Math.abs(dragYaw) > 0.002 ||
      Math.abs(targetYaw() - yaw) > 0.001 || Math.abs(targetPitch() - pitch) > 0.001);
    if (moving && visible) {
      draw(quality);
      frame = requestAnimationFrame(tick);
    } else {
      // Come to rest on one sharp frame, then stop.
      last = 0;
      samples = [];
      if (visible) draw(1);
    }
  }

  function wake() {
    if (!frame && visible) frame = requestAnimationFrame(tick);
  }

  new ResizeObserver(([entry]) => {
    cssWidth = entry.contentRect.width;
    cssHeight = entry.contentRect.height;
    wake();
  }).observe(canvas);

  new IntersectionObserver((entries) => {
    // One call can carry several changes, oldest first. Only the last is current.
    visible = entries[entries.length - 1].isIntersecting;
    wake();
  }).observe(canvas);

  addEventListener('scroll', () => { if (!frozen) wake(); }, { passive: true });
  addEventListener('pointermove', (event) => {
    if (frozen || !visible) return;
    if (dragFrom !== null) dragYaw = (event.clientX - dragFrom) * 0.006;
    else if (event.pointerType === 'mouse') {
      pointerYaw = (event.clientX / innerWidth - 0.5) * 0.5;
      pointerPitch = (event.clientY / innerHeight - 0.5) * 0.3;
    }
    wake();
  }, { passive: true });
  canvas.addEventListener('pointerdown', (event) => {
    if (frozen) return;
    dragFrom = event.clientX - dragYaw / 0.006;
    canvas.setPointerCapture(event.pointerId);
  });
  for (const type of ['pointerup', 'pointercancel'] as const) {
    canvas.addEventListener(type, () => { dragFrom = null; wake(); });
  }

  calm.addEventListener('change', () => {
    if (calm.matches) freeze();
    else frozen = false;
    wake();
  });

  canvas.addEventListener('webglcontextlost', () => {
    cancelAnimationFrame(frame);
    visible = false;
    onLost();
  }, { once: true });
}
