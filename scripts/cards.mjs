import * as icons from 'simple-icons';
import { accent, group, label, measure, palette, panel, profile, rect } from './svg.mjs';
import { river } from './landscape.mjs';

export const count = value => value.toLocaleString('en-US');
const secondary = '#a1a1aa';

export function hero(stats) {
  const columns = [
    ['Commits', stats.commits], ['Stars', stats.stars], ['Repos', stats.repos],
    ['GitHub followers', stats.followers], ['Public gists', stats.gists],
  ];
  const alt = `${profile.name}, ${profile.tagline}. ` +
    columns.map(([key, value]) => count(value) + ' ' + (key.startsWith('GitHub') ? key : key.toLowerCase())).join(', ');
  const widths = columns.map(([key, value]) => Math.max(measure(key, 18), measure(count(value), 34, true)));
  const gap = (1088 - widths.reduce((a, b) => a + b)) / (columns.length - 1);
  let x = 56;
  const numbers = columns.map(([key, value], i) => {
    const column = label(count(value), x, 439, 34, '#fff', true) + label(key, x, 473, 18, secondary);
    x += widths[i] + gap;
    return column;
  }).join('');
  return { alt, image: panel(alt, 1200, 500, river(palette) +
    label(profile.name, 56, 262, 64, '#fff', true, 765) +
    label(profile.tagline, 56, 321, 26, '#c4c4cc', false, 624) +
    rect(0, 380, 1200, 1, 0, '#303030') + numbers) };
}

export function stack() {
  const items = profile.stack.map(key => icons[key]);
  const alt = 'Stack: ' + items.map(icon => icon.title).join(', ');
  const logos = items.map((icon, i) => {
    const path = `<path class="logo" style="animation-delay:${(i * 0.35).toFixed(2)}s" d="${icon.path}"/>`;
    return group(18 + 1120 * (i + 0.5) / items.length, 38, path, 44 / 24);
  });
  const style = `<style>.logo{fill:#fff;opacity:.54;animation:glow 4.9s ease-in-out infinite}
    @keyframes glow{0%,26%,100%{fill:#fff;opacity:.54}10%{fill:${accent};opacity:1}}</style>`;
  return { alt, image: panel(alt, 1200, 120, style + logos.join('')) };
}

function trophy(i) {
  const colors = [
    ['#fff7ca', '#ffdc45', '#e4a02b', '#965726'],
    ['#fbffed', accent, '#7eac3e', '#4f762c'],
    ['#ffffff', '#d6dde3', '#989fa6', '#686e74'],
    ['#ffe6c9', '#f8af6a', '#cf743b', '#84401c'],
  ][i];
  // Four layers of pixel art, then a narrow glint clipped to the silhouette.
  const shape = 'M2 0H12V1H14V6H12V7H10V8H8V11H10V12H11V14H3V12H4V11H6V8H4V7H2V6H0V1H2Z M1 2V5H3V4H2V2Z M12 2V4H11V5H13V2Z';
  return group(34 + i * 294, 49, `
    <clipPath id="cup${i}"><path clip-rule="evenodd" d="${shape}"/></clipPath>
    <g clip-path="url(#cup${i})" shape-rendering="crispEdges">
      ${rect(0, 0, 14, 14, 0, colors[2])}
      <path fill="${colors[1]}" d="M0 0H12V1H10V5H9V6H7V7H3V5H0ZM6 8H7V11H6ZM4 11H8V12H9V13H3V12H4Z"/>
      <path fill="${colors[0]}" d="M2 0H10V1H2ZM4 1H5V5H4ZM5 5H6V6H5ZM4 12H6V13H4Z"/>
      <path fill="${colors[3]}" d="M11 0H12V1H14V7H10V8H8V11H12V14H3V13H10V12H8V11H7V7H8V6H10V5H11Z"/>
      <path class="glint" style="animation-delay:${i * 0.55}s" d="M-6 0H-3L-9 14H-12Z" fill="#fff" opacity=".8"/>
    </g>`, 3.7);
}

export function achievements() {
  const alt = 'GitHub achievements: ' + profile.achievements.map(([name, detail]) => `${name} (${detail})`).join(', ');
  const row = profile.achievements.map(([name, detail], i) => {
    const x = 101 + i * 294;
    return trophy(i) + label(name, x, 68, 21, '#fff', true, 206) + label(detail, x, 97, 17, secondary, false, 202);
  }).join('');
  const style = '<style>.glint{animation:shine 6s linear infinite}@keyframes shine{0%{transform:translateX(0)}10%,100%{transform:translateX(27px)}}</style>';
  return { alt, image: panel(alt, 1200, 150, style + row) };
}

export function calendar(stats) {
  const total = count(stats.contributions);
  const caption = 'contributions in the last year';
  const alt = total + ' ' + caption;
  const colors = ['#282828', '#405c30', palette[5], accent, palette[9]];
  const legend = label('less', 989, 66, 16, secondary) +
    colors.map((fill, i) => rect(1026 + i * 17, 54, 13, 13, 2, fill)).join('') +
    label('more', 1115, 66, 16, secondary);
  const grid = stats.weeks.map((week, col) => {
    const x = (52 + col * 1079 / (stats.weeks.length - 1)).toFixed(1);
    return [...week].map((value, day) => {
      if (value === '-') return '';
      const delay = (0.03 * col + 0.02 * day).toFixed(2);
      const y = (100 + day * 20.6).toFixed(1);
      return `<rect class="day" style="animation-delay:${delay}s" x="${x}" y="${y}" width="17" height="17" rx="2" fill="${colors[value]}"/>`;
    }).join('');
  }).join('');
  const style = `<style>.day{transform-box:fill-box;transform-origin:center;animation:wave 5s ease-in-out infinite}
    @keyframes wave{0%,15%,100%{transform:scale(1);opacity:1}7%{transform:scale(.74);opacity:.4}}</style>`;
  return { alt, image: panel(alt, 1200, 281, style + label(total, 52, 72, 32, '#fff', true) +
    label(caption, 68 + measure(total, 32, true), 71, 20, secondary) + legend + grid) };
}

export function footer() {
  const divider = 76 + measure(profile.handle, 42, true);
  const alt = `${profile.handle} — Nice to see you here`;
  return { alt, image: panel(alt, 1230, 120, label(profile.handle, 44, 75, 42, '#fff', true) +
    rect(divider, 38, 1, 44, 0, '#383838') + label('Nice to see you here', divider + 32, 71, 30, secondary)) };
}

export function contact(mail) {
  const alt = mail ? 'Email ' + profile.email : 'GitHub Gists';
  const icon = mail
    ? '<g stroke="#fff" stroke-linejoin="round" stroke-width="4" fill="none"><rect x="34" y="40" width="52" height="40" rx="7"/><path d="M35 44 60 63 85 44"/></g>'
    : group(34, 34, `<path fill="#fff" d="${icons.siGithub.path}"/>`, 52 / 24);
  return { alt, image: panel(alt, 120, 120, icon, 15) };
}
