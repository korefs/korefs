import { readFileSync } from 'node:fs';
import { accent, base, circle, group, label, palette, rect, svg } from './svg.mjs';
import { sky } from './landscape.mjs';

// The Ditto and Bloodrop screenshots are from the public docs in their respective repositories.
function screenshot(name) {
  const data = readFileSync(`assets/screens/${name}.png`).toString('base64');
  return `<image width="600" height="366" preserveAspectRatio="xMidYMid slice" href="data:image/png;base64,${data}"/>`;
}

function player() {
  const grooves = Array.from({ length: 16 }, (_, i) =>
    `<circle cx="151" cy="163" r="${46 + i * 4}" fill="none" stroke="#fff" opacity=".095"/>`).join('');
  const bars = Array.from({ length: 46 }, (_, i) => {
    const h = 4 + 25 * (0.5 + 0.5 * Math.cos(i / 3)) * (0.82 + 0.18 * Math.cos(i * 9));
    return rect(311 + i * 5.2, 173 - h / 2, 3, h, 1, i < 21 ? accent : '#61675e');
  }).join('');
  return `<defs>
    <radialGradient id="glow" cx="25%" cy="35%" r="72%">
      <stop stop-color="#637d37"/><stop offset="1" stop-color="#101211"/>
    </radialGradient>
    <linearGradient id="record" x2="1" y2=".45">
      <stop stop-color="#070907"/><stop offset=".32" stop-color="#333532"/>
      <stop offset=".5" stop-color="#0b0c0a"/><stop offset=".7" stop-color="#282a27"/><stop offset="1" stop-color="#080808"/>
    </linearGradient>
  </defs>
  ${rect(0, 0, 600, 366, 0, 'url(#glow)')}
  ${label('Groova', 22, 32, 19, '#fff', true)}
  ${circle(549, 25, 3, '#ccc') + circle(560, 25, 3, '#ccc') + circle(571, 25, 3, '#ccc')}
  ${circle(151, 168, 117, '#10110f') + circle(151, 163, 116, 'url(#record)') + grooves}
  ${circle(151, 163, 43, accent) + circle(151, 163, 8, '#171a16')}
  ${label('Listen together', 309, 107, 29, '#fff', true)}
  ${label('Shared queue', 310, 134, 17, '#c1c9bf')}
  ${bars}
  ${circle(429, 237, 29, accent)}
  <path fill="#161a12" d="M419 225h7v24h-7zm13 0h7v24h-7z"/>
  <path fill="white" d="M354 227h4v20h-4zm5 10 16-10v20zm145-10h-4v20h4zm-5 10-16-10v20z"/>
  ${rect(30, 319, 540, 5, 2, '#535752') + rect(30, 319, 244, 5, 2, accent) + circle(274, 321, 6, accent)}
  ${label('1:42', 30, 346, 13, '#ddd') + label('3:46', 546, 346, 13, '#ddd')}`;
}

function drive() {
  const files = ['Backups', 'Documents', 'Music', 'Pictures'].map((name, i) => {
    const y = 124 + i * 35;
    return (i === 0 ? rect(238, y - 21, 227, 32, 4, '#273529', accent, 2) : '') +
      group(250, y - 10, '<path fill="#ced5ca" d="M0 0h7l2 3h9v11H0z"/>') +
      label(name, 281, y + 3, 14) + label('›', 447, y + 4, 20, '#bbb');
  }).join('');
  function buttons(x, y) {
    return circle(x, y - 20, 9, '#191c1a') + circle(x, y + 20, 9, '#191c1a') +
      circle(x - 20, y, 9, '#191c1a') + circle(x + 20, y, 9, '#191c1a');
  }
  function stick(x, y) {
    return circle(x, y + 2, 24, '#181a19') + circle(x, y, 21, '#494a49') + circle(x, y, 19, '#303130');
  }
  return `<defs>
    <radialGradient id="light"><stop stop-color="#555e4b"/><stop offset="1" stop-color="#111310"/></radialGradient>
    <linearGradient id="case" x1="0" y1="0" x2=".1" y2="1">
      <stop stop-color="#fafff6"/><stop offset=".6" stop-color="#d4d8d1"/><stop offset="1" stop-color="#959b93"/>
    </linearGradient>
  </defs>
  ${rect(0, 0, 600, 366, 0, 'url(#light)')}
  ${rect(23, 60, 554, 255, 53, '#080909') + rect(23, 55, 554, 255, 53, 'url(#case)')}
  ${rect(100, 55, 400, 255, 3, '#070807') + rect(118, 75, 364, 215, 2, '#202220')}
  ${rect(73, 76, 18, 5, 1, '#222') + rect(509, 76, 18, 5, 1, '#222') + rect(515, 70, 5, 17, 1, '#222')}
  ${stick(61, 137) + buttons(61, 211) + stick(539, 211) + buttons(539, 137)}
  ${circle(521, 269, 9, '#333') + rect(72, 260, 15, 15, 2, '#444')}
  ${label('Switch Drive', 133, 98, 15, '#fff', true)}
  ${rect(132, 105, 87, 2, 1, accent)}
  ${['Google Drive', 'Home Storage', 'Downloads', 'Settings'].map((str, i) => label(str, 133, 134 + i * 29, 12, i ? '#ddd' : accent)).join('')}
  ${rect(229, 108, 1, 145, 0, '#444') + files}
  ${rect(132, 258, 336, 1, 0, '#444') + label('B   Back      A   Open', 362, 278, 11)}`;
}

const screens = { Ditto: () => screenshot('ditto'), Groova: player, bloodrop: () => screenshot('bloodrop'), 'switch-drive': drive };

export function projectCard(project, index, alt) {
  const body = `<clipPath id="tile">${rect(0, 0, 1200, 630, 26, '#fff')}</clipPath>
  <g clip-path="url(#tile)">
    ${rect(0, 0, 1200, 630, 0, base) + sky(palette, index)}
    ${rect(56, 46, 130, 50, 25, '#151614') + label('Project', 75, 80, 26, '#fff', true)}
    ${label(project.name, 56, 474, 76, '#fff', true, 456)}
    ${project.lines.map((str, i) => label(str, 56, 534 + i * 36, 28, '#bcbcbc', false, 455)).join('')}
    ${rect(541, 167, 602, 402, 13, '#2c2c2c', '#505050', 2)}
    ${[562, 581, 600].map(x => circle(x, 185, 5.5, '#606060')).join('')}
    <clipPath id="window"><path d="M542 202H1142V556Q1142 568 1130 568H554Q542 568 542 556Z"/></clipPath>
    <g clip-path="url(#window)">${group(542, 202, screens[project.repo]())}</g>
  </g>`;
  // Include half the gutter in each image so adjacent GitHub links cannot wrap.
  return svg(alt, 1222, index < 2 ? 660 : 630, group(index % 2 ? 22 : 0, 0, body));
}
