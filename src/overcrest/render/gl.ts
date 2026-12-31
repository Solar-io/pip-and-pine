// The few WebGL2 calls everything else is built from.
import { hash, mix } from './math';

export type GL = WebGL2RenderingContext;
export interface Program {
  id: WebGLProgram;
  at: Record<string, WebGLUniformLocation | null>;
}

export function program(gl: GL, vertex: string, fragment: string): Program {
  const id = gl.createProgram()!;
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, '#version 300 es\n' + source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error('Shader: ' + gl.getShaderInfoLog(shader));
    gl.attachShader(id, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(id);
  if (!gl.getProgramParameter(id, gl.LINK_STATUS) && !gl.isContextLost()) throw Error('Program: ' + gl.getProgramInfoLog(id));
  const at: Program['at'] = {};
  const count = gl.getProgramParameter(id, gl.ACTIVE_UNIFORMS) || 0;
  for (let i = 0; i < count; i++) {
    const name = gl.getActiveUniform(id, i)!.name.replace('[0]', '');
    at[name] = gl.getUniformLocation(id, name);
  }
  return { id, at };
}

export function buffer(gl: GL, data: AllowSharedBufferSource | number, target: number = gl.ARRAY_BUFFER, usage: number = gl.STATIC_DRAW) {
  const id = gl.createBuffer()!;
  gl.bindBuffer(target, id);
  if (typeof data === 'number') gl.bufferData(target, data, usage);
  else gl.bufferData(target, data, usage);
  return id;
}

let grain: Uint8Array | undefined;
const SIZE = 256;
/** Tiling noise: soft, fine, cracks, speckle. Every surface borrows its texture from this. */
function noisePixels() {
  if (grain) return grain;
  const out = new Uint8Array(SIZE * SIZE * 4);
  const layer = (cells: number, seed: number) => {
    const grid = Float32Array.from({ length: cells * cells }, (_, i) => hash(i + seed * 977, seed));
    return (x: number, y: number) => {
      const u = (x / SIZE) * cells, v = (y / SIZE) * cells;
      const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j;
      const s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b);
      const g = (p: number, q: number) => grid[((q + cells) % cells) * cells + ((p + cells) % cells)];
      return mix(mix(g(i, j), g(i + 1, j), s), mix(g(i, j + 1), g(i + 1, j + 1), s), t);
    };
  };
  const soft = [4, 8, 16, 32].map((n, i) => layer(n, i + 1)), fine = [24, 48, 96, 192].map((n, i) => layer(n, i + 11));
  const cells = 14, spots = Array.from({ length: cells * cells }, (_, i) => [hash(i, 51), hash(i, 52)]);
  for (let y = 0; y < SIZE; y++)
    for (let x = 0; x < SIZE; x++) {
      const o = (y * SIZE + x) * 4;
      let a = 0, b = 0;
      for (let k = 0; k < 4; k++) {
        a += soft[k](x, y) * [0.46, 0.27, 0.17, 0.1][k];
        b += fine[k](x, y) * [0.4, 0.3, 0.18, 0.12][k];
      }
      const u = (x / SIZE) * cells, v = (y / SIZE) * cells, i = Math.floor(u), j = Math.floor(v);
      let near = 9, next = 9;
      for (let q = -1; q < 2; q++)
        for (let p = -1; p < 2; p++) {
          const spot = spots[((j + q + cells) % cells) * cells + ((i + p + cells) % cells)];
          const d = Math.hypot(i + p + spot[0] - u, j + q + spot[1] - v);
          if (d < near) (next = near), (near = d);
          else if (d < next) next = d;
        }
      out[o] = Math.max(0, Math.min(255, ((a - 0.5) * 1.9 + 0.5) * 255));
      out[o + 1] = Math.max(0, Math.min(255, ((b - 0.5) * 1.9 + 0.5) * 255));
      out[o + 2] = Math.min(255, (next - near) * 300);
      out[o + 3] = hash(x + 31, y + 77) * 255;
    }
  return (grain = out);
}
export function noiseTexture(gl: GL) {
  const id = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, id);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, SIZE, SIZE, 0, gl.RGBA, gl.UNSIGNED_BYTE, noisePixels());
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  sharpen(gl, 6);
  return id;
}
export function sharpen(gl: GL, level: number) {
  const ext = gl.getExtension('EXT_texture_filter_anisotropic');
  if (ext) gl.texParameteri(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(level, gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
}
export function pictureTexture(gl: GL, source: HTMLCanvasElement) {
  const id = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, id);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  sharpen(gl, 4);
  return id;
}
/** Art with clear parts: colour is carried with its cover so edges stay clean when it shrinks. */
export function artTexture(gl: GL, source: HTMLCanvasElement) {
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const id = pictureTexture(gl, source);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  sharpen(gl, 8);
  return id;
}

export interface Target {
  frame: WebGLFramebuffer;
  texture: WebGLTexture;
  width: number;
  height: number;
}
export function target(gl: GL, width: number, height: number): Target {
  const texture = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, width, height);
  for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]])
    gl.texParameteri(gl.TEXTURE_2D, name, value);
  const frame = gl.createFramebuffer()!;
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  return { frame, texture, width, height };
}
export function drop(gl: GL, t: Target | undefined) {
  if (!t) return;
  gl.deleteFramebuffer(t.frame);
  gl.deleteTexture(t.texture);
}
