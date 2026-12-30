import { crc32, deflateSync } from 'node:zlib';

// One byte per pixel. A horizontal strip keeps the entire loop inside a single SVG.
function indexedPng(width, height, palette, pixels) {
  function uint(n) {
    const bytes = Buffer.alloc(4);
    bytes.writeUInt32BE(n);
    return bytes;
  }
  function chunk(name, ...data) {
    const body = Buffer.concat([Buffer.from(name), ...data]);
    return Buffer.concat([uint(body.length - 4), body, uint(crc32(body))]);
  }
  const rows = Buffer.alloc((width + 1) * height);
  for (let y = 0; y < height; y++) rows.set(pixels.subarray(y * width, (y + 1) * width), y * (width + 1) + 1);
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', uint(width), uint(height), Buffer.from([8, 3, 0, 0, 0])),
    chunk('PLTE', Buffer.from(palette.join('').replaceAll('#', ''), 'hex')),
    chunk('IDAT', deflateSync(rows, { level: 9 })), chunk('IEND'),
  ]).toString('base64');
}

const { sin, cos, exp, abs, floor, round, min, max, hypot, PI } = Math;
const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function dither(x, y, light) {
  return min(9, max(0, floor(light + bayer[4 * (y & 3) + (x & 3)] / 16)));
}

function noise(x, y) {
  const n = sin(x * 157.83 + y * 36.81) * 43758.5453;
  return n - floor(n);
}

function canvas(w, h) {
  const pixels = Buffer.alloc(w * h);
  function dot(x, y, color) {
    x = round(x);
    y = round(y);
    if (x >= 0 && y >= 0 && x < w && y < h) pixels[y * w + x] = color;
  }
  function line(x, y, tx, ty, color) {
    const steps = max(1, abs(tx - x), abs(ty - y));
    for (let i = 0; i <= steps; i++) dot(x + (tx - x) * i / steps, y + (ty - y) * i / steps, color);
  }
  return { pixels, dot, line };
}

function palm({ line, dot }, x, y, height, lean) {
  for (let i = 0; i <= height; i++) {
    const offset = lean * (1 - (i / height) ** 2);
    dot(x + offset, y + i, 0);
    dot(x + offset - 1, y + i, 0);
  }
  for (const side of [-1, 1]) {
    for (const [width, rise, drop] of [[0.47, 0.31, 0.51], [0.33, 0.57, 0.52], [0.24, 0.03, 0.4]]) {
      for (let i = 0; i <= 12; i++) {
        const t = i / 12, px = x + lean + side * width * height * t;
        const py = y + height * (drop * t * t - rise * t);
        line(px, py, px - side, py + (i % 3 === 0 ? 1 : 2), 0);
      }
    }
  }
}

function sailboat({ line }, x, y, size, brightness) {
  for (let j = 0; j < size; j++) {
    for (let k = -floor(j * 0.55); k <= floor(j * 0.12); k++) {
      const shade = 4.8 - 4 * k / (j + 1) + 1.8 * (1 - j / size);
      line(x + k, y + j, x + k, y + j, dither(x + k, y + j, shade * brightness));
    }
  }
  line(x - size * 0.75, y + size, x + size * 0.35, y + size, round(4 * brightness));
  line(x - size * 0.65, y + size + 1, x + size * 0.25, y + size + 1, 0);
}

function riverFrame(phase) {
  const scene = canvas(300, 95);
  const { dot } = scene;
  for (let y = 0; y < 95; y++) {
    for (let x = 0; x < 300; x++) {
      const visibility = 0.17 + 0.83 / (1 + exp((146 - x) / 14));
      const moon = hypot(x - 202, y - 2);
      let light = 0.55 + 3.4 * exp(-moon / 44) + 3.5 * exp(-moon / 19);
      light += 0.28 * sin(x / 17 + y / 10) + 0.2 * sin(x / 6 - y / 4);
      if (moon < 11.5) light = 9.5 - noise(x, y) * 0.7;
      const star = noise(x, y);
      if (star > 0.994 && moon > 15) light += 3 + 2 * sin(phase + 29 * x + y);
      if (star > 0.9992 && moon > 15) light = 9;
      // Distant dunes and the lit east faces of the pyramids.
      if (y > 58 + 3 * sin(x / 9) + 4 * sin(x / 15)) light = 1.35;
      for (const [peak, top] of [[181, 38], [304, 29], [255, 6]]) {
        const dy = y - top;
        if (dy >= abs(x - peak) && y < 72) {
          const brick = noise(floor((x + (y % 4) * 2) / 7), floor(y / 2));
          light = (x > peak + dy * 0.16 ? 4.1 : 0.98) + 0.6 * brick - (y % 4 === 2 ? 0.36 : 0);
        }
      }
      if (y >= 69 + 2 * sin(x * 0.08) + 0.8 * sin(x * 0.35)) light = 0.55 + noise(x, y) * 0.5;
      if (y >= 77) {
        const row = y - 77;
        const drift = sin(phase + 2 * row) * 2 + 3 * sin(row * 17);
        const distance = x - 204 - drift - row * 0.7;
        const band = exp(-((distance / (18 + row * 0.9)) ** 2));
        const ripple = sin(x / 4 + sin(y * 2) * 9 + phase) + cos(x / 2.3 + 4 * y - phase) * 0.52;
        light = 0.65 + 0.5 * sin(y * 12.5 + x / 17) + 0.7 * ripple;
        light += band * (4.5 + 3.3 * ripple + 1.7 * cos(1.8 * y + phase));
        light += 3.6 * exp(-(((x - 245) / 8) ** 2)) * max(0, ripple) * exp(-row / 8);
      }
      dot(x, y, dither(x, y, light * visibility));
    }
  }
  for (const p of [[168, 49, 22, -2], [196, 55, 16, 2], [233, 56, 15, -1], [270, 47, 24, -3], [289, 55, 16, -1]]) {
    palm(scene, ...p);
  }
  sailboat(scene, 39, 52, 22, 0.25);
  sailboat(scene, 247, 54, 20, 1);
  return scene.pixels;
}

export function river(palette) {
  const frames = 12, w = 300, h = 95, width = frames * w;
  const strip = Buffer.alloc(width * h);
  for (let i = 0; i < frames; i++) {
    const frame = riverFrame(i * 2 * PI / frames);
    for (let y = 0; y < h; y++) frame.copy(strip, y * width + i * w, y * w, (y + 1) * w);
  }
  const png = indexedPng(width, h, palette, strip);
  return `<style>.river{animation:flow 2s steps(${frames}) infinite}@keyframes flow{to{transform:translateX(-${width}px)}}</style>
    <svg width="1200" height="380" viewBox="0 0 300 95" overflow="hidden">
      <image class="river" width="${width}" height="${h}" image-rendering="optimizeSpeed" style="image-rendering:pixelated" href="data:image/png;base64,${png}"/>
    </svg>`;
}

// The four project headers share the same palette and pixel scale as the river.
export function sky(palette, index) {
  const w = 250, h = 92;
  const { pixels, dot, line } = canvas(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const star = noise(x, y + index * h);
      const haze = y + 11 * sin(x / 47 + index) - 7 * cos(x / 23) - 21;
      const cloud = 0.65 * sin(y / 4 + x / 21) + 0.28 * sin(y / 2 - x / 15);
      let light = 0.7 + (1.8 + cloud) * exp(-((haze / 15) ** 2)) + star * 0.4;
      if (star > 0.98) light += 1.5 + (star - 0.98) * 230;
      if (index === 0) {
        const dx = x - 194, dy = y - 24, r = hypot(dx, dy);
        light += 2.2 * exp(-r / 17);
        if (r < 14) light = 4.4 - (dx + dy) / 5 + 0.55 * sin(y * 2 + x / 2);
        const orbit = hypot(dx, (dy + dx * 0.32) * 4);
        if (orbit > 22 && orbit < 32 && (dy + dx * 0.32 > 0 || r >= 14)) light = 6 + 1.6 * cos(orbit * 2);
      } else if (index === 1) {
        const m = hypot(x - 175, y - 17);
        light += 3 * exp(-m / 18);
        if (m < 8) light = 9;
      } else if (index === 2) {
        const tail = (x + floor(y / 3)) % 11;
        const streak = (y + floor(67 * noise(x + floor(y / 3), 13))) % 70;
        if (tail < 2 && streak < 17) light += 4.2 * (streak / 17) ** 2;
      } else {
        const ridge = 31 + sin(x / 19) * 8 + sin(x / 5) * 2 + sin(x / 1.8) - abs(x % 48 - 24) * 0.45;
        if (y >= ridge) light = (x % 48 < 24 ? 3.8 : 1.6) + star - (y - ridge) / 7;
      }
      dot(x, y, dither(x, y, light * min(1, (h - y) / 51)));
    }
  }
  if (index === 1) {
    for (let i = 0; i < 2; i++) {
      for (let x = 0; x < w; x += 4) {
        const top = round(22 + i * 9 + 13 * noise(x, i) + 5 * sin(x / 20));
        for (let j = 0; j < 25; j++) {
          const s = floor(j / 5 + sin(j * 1.5));
          line(x - s, top + j, x + s, top + j, i ? 0 : 2);
        }
      }
    }
  }
  return `<image width="1200" height="441.6" image-rendering="optimizeSpeed" style="image-rendering:pixelated" href="data:image/png;base64,${indexedPng(w, h, palette, pixels)}"/>`;
}
