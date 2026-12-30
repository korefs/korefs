import opentype from 'opentype.js';
import { readFileSync } from 'node:fs';

export const profile = JSON.parse(readFileSync('profile.json', 'utf8'));
export const accent = profile.accent;
export const base = '#1A1A1A';
export const palette = [base, '#1D251D', '#263625', '#374E2E', '#526F3E', '#70974C', '#94C854', accent, '#D8FFA0', '#F2FFDD'];
const regular = opentype.loadSync('assets/fonts/Geist-Regular.ttf');
const semibold = opentype.loadSync('assets/fonts/Geist-SemiBold.ttf');

export const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
export const rect = (x, y, w, h, radius, fill, stroke = 'none', width = 1) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
export const circle = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
export const group = (x, y, body, scale = 1) => `<g transform="translate(${x} ${y}) scale(${scale})">${body}</g>`;
export const measure = (str, size, bold = false) => (bold ? semibold : regular).getAdvanceWidth(str, size, { letterSpacing: bold ? -0.02 : 0 });
export function label(str, x, y, size, color = '#fff', bold = false, maxWidth = Infinity) {
  const font = bold ? semibold : regular;
  const fit = Math.min(size, size * maxWidth / measure(str, size, bold));
  const path = font.getPath(str, x, y, fit, { letterSpacing: bold ? -0.02 : 0 });
  return `<path fill="${color}" d="${path.toPathData(1)}"/>`;
}

export function svg(title, w, h, content) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img">
<title>${escape(title)}</title>
${content}
<style>@media(prefers-reduced-motion: reduce){*{animation:none!important}}</style>
</svg>\n`;
}
export function panel(title, w, h, content, gutter = 0) {
  const body = `<clipPath id="round">${rect(0, 0, w, h, 18, '#fff')}</clipPath>
<g clip-path="url(#round)">${rect(0, 0, w, h, 0, base)}${content}</g>
${rect(.5, .5, w - 1, h - 1, 18, 'none', '#303030')}`;
  return svg(title, w + gutter, h, gutter ? group(gutter, 0, body) : body);
}
