import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { achievements, calendar, contact, footer, hero, stack } from './cards.mjs';
import { fetchStats } from './github.mjs';
import { projectCard } from './projects.mjs';
import { escape, profile } from './svg.mjs';

const refresh = process.argv.includes('--refresh');
const stats = refresh ? await fetchStats(profile.user) : JSON.parse(readFileSync('stats.json', 'utf8'));
const github = 'https://github.com/' + profile.user;
const files = new Map();

function card(path, { image, alt }, width = 100, href) {
  const src = 'assets/' + path + '.svg';
  files.set(src, image);
  const img = `<img src="${src}" width="${width}%" alt="${escape(alt)}" />`;
  return href ? `<a href="${escape(href)}">${img}</a>` : img;
}

const projects = profile.projects.map((project, index) => {
  const alt = project.name + ' — ' + project.lines.join(' ');
  const image = projectCard(project, index, alt);
  return card('projects/' + project.repo.toLowerCase(), { image, alt }, 50, github + '/' + project.repo);
});

// Keep links adjacent within each row. GitHub counts whitespace against percentage widths.
const rows = [
  card('cards/hero', hero(stats)),
  card('cards/stack', stack(), 100, github + '/skills'),
  projects.join(''),
  card('cards/achievements', achievements(), 100, github + '?tab=achievements'),
  card('cards/contributions', calendar(stats)),
  card('cards/footer', footer(), 82, 'https://groova.cc/') +
    card('cards/github', contact(false), 9, 'https://gist.github.com/' + profile.user) +
    card('cards/mail', contact(true), 9, 'mailto:' + profile.email),
];
const readme = [
  '<!-- Generated from profile.json. Run npm ci, then npm run build. -->',
  ...rows.map(row => `<p align="center">\n${row}\n</p>`),
].join('\n\n') + '\n';

mkdirSync('assets/cards', { recursive: true });
mkdirSync('assets/projects', { recursive: true });
for (const [path, image] of files) writeFileSync(path, image);
if (refresh) writeFileSync('stats.json', JSON.stringify(stats, null, 2) + '\n');
writeFileSync('README.md', readme);
