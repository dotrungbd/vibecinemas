import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { movies } from '../src/data.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outputDirectory = path.join(root, 'public', 'images', 'lotte');

function escapeXml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function getTheme(genre) {
  const value = genre.toLocaleLowerCase('vi');
  if (value.includes('kinh dị')) return { kind: 'horror', start: '#180f27', end: '#713d54', glow: '#e9b18a', detail: '#9e6377' };
  if (value.includes('hoạt hình')) return { kind: 'animation', start: '#102d48', end: '#de8b53', glow: '#ffd487', detail: '#72c2ad' };
  if (value.includes('hành động') || value.includes('giật gân')) return { kind: 'action', start: '#111f38', end: '#a94b38', glow: '#ffcb79', detail: '#88b5d5' };
  if (value.includes('trực tiếp')) return { kind: 'live', start: '#17153b', end: '#59469a', glow: '#f4c989', detail: '#d47db1' };
  if (value.includes('tình cảm')) return { kind: 'romance', start: '#40223c', end: '#ba6578', glow: '#ffd5b5', detail: '#e8a5ae' };
  if (value.includes('tài liệu')) return { kind: 'documentary', start: '#122d3d', end: '#59838a', glow: '#f4d197', detail: '#a9d0c0' };
  if (value.includes('gia đình') || value.includes('hài')) return { kind: 'family', start: '#19445a', end: '#db8a56', glow: '#ffe1a0', detail: '#8ecdb7' };
  if (value.includes('khoa học viễn tưởng') || value.includes('phiêu lưu')) return { kind: 'fantasy', start: '#14283e', end: '#53629a', glow: '#f6d58f', detail: '#a5b9df' };
  return { kind: 'drama', start: '#182b3d', end: '#92745e', glow: '#efd0a0', detail: '#83b3a5' };
}

function createIllustration(movie) {
  const theme = getTheme(movie.genre);
  const seed = Number(movie.id.slice('lotte-'.length)) || 1;
  const x = 95 + (seed * 7) % 210;
  const y = 105 + (seed * 11) % 120;
  const shift = seed % 58;
  const art = {
    horror: `
      <circle cx="${x}" cy="116" r="52" fill="${theme.glow}" opacity=".72"/>
      <path d="M0 335 90 256l49 38 86-124 55 83 63-45 57 43v291H0Z" fill="#171526" opacity=".92"/>
      <path d="M${x - 45} 348v-76l45-37 47 37v76m-74-26h15v26h-15m41-26h15v26h-15" fill="${theme.detail}" opacity=".9"/>
      <path d="M0 373q90-40 180 0t220 0v169H0Z" fill="#101321" opacity=".78"/>`,
    animation: `
      <circle cx="${x}" cy="151" r="65" fill="${theme.glow}" opacity=".9"/>
      <path d="M0 325q72-78 145 0t145 0 110 0v217H0Z" fill="${theme.detail}" opacity=".8"/>
      <path d="M0 378q92-68 184 0t216 0v164H0Z" fill="#18384b" opacity=".86"/>
      <g fill="#fff0bd" opacity=".8"><circle cx="${45 + shift}" cy="106" r="5"/><circle cx="${325 - shift}" cy="164" r="4"/><circle cx="${278 + shift / 2}" cy="78" r="3"/></g>
      <path d="M${x - 36} 254q36-44 72 0" fill="none" stroke="#fff0bd" stroke-width="8" stroke-linecap="round"/>`,
    action: `
      <circle cx="${x}" cy="${y}" r="88" fill="${theme.detail}" opacity=".65"/>
      <circle cx="${x}" cy="${y}" r="53" fill="${theme.glow}" opacity=".8"/>
      <path d="m0 124 148 80L12 211l180 40L0 294m400-177-137 77 126-17-176 71 187-8" fill="none" stroke="#f4d5a5" stroke-width="7" opacity=".48"/>
      <path d="m0 370 95-55 44 31 69-113 65 82 47-42 80 46v223H0Z" fill="#152137" opacity=".9"/>
      <path d="m${x - 24} ${y + 22} 26-55 28 55-27 28z" fill="#fff0c8" opacity=".78"/>`,
    live: `
      <path d="M75 0 174 292H0Zm250 0-99 292h174Z" fill="${theme.glow}" opacity=".2"/>
      <circle cx="${x}" cy="209" r="92" fill="none" stroke="${theme.detail}" stroke-width="4" opacity=".7"/>
      <circle cx="${x}" cy="209" r="61" fill="none" stroke="${theme.glow}" stroke-width="5" opacity=".85"/>
      <circle cx="${x}" cy="209" r="20" fill="${theme.glow}"/>
      <g fill="${theme.detail}" opacity=".85">${[0, 1, 2, 3, 4, 5, 6].map((index) => `<rect x="${88 + index * 34}" y="${357 - (index % 3) * 18}" width="15" height="${74 + (index % 3) * 18}" rx="7"/>`).join('')}</g>
      <path d="M0 451h400v91H0z" fill="#15162d" opacity=".8"/>`,
    romance: `
      <circle cx="${x - 28}" cy="170" r="73" fill="${theme.glow}" opacity=".55"/>
      <circle cx="${x + 37}" cy="170" r="73" fill="${theme.detail}" opacity=".68"/>
      <path d="M0 304c88-84 136 89 219 9s117-60 181-16v245H0Z" fill="#482744" opacity=".76"/>
      <path d="M0 374c99-69 145 57 238 8s116-41 162 8" fill="none" stroke="#ffe2c6" stroke-width="7" opacity=".72"/>
      <g fill="${theme.glow}" opacity=".8"><circle cx="${56 + shift}" cy="92" r="4"/><circle cx="${302 - shift}" cy="115" r="5"/><circle cx="342" cy="226" r="3"/></g>`,
    documentary: `
      <circle cx="${x}" cy="177" r="57" fill="${theme.glow}" opacity=".78"/>
      <path d="M0 271h400v5H0zm0 48h400v3H0zm0 64h400v4H0z" fill="${theme.detail}" opacity=".75"/>
      <path d="M0 339q72-47 145 0t145 0 110 0v203H0Z" fill="#183b4a" opacity=".8"/>
      <path d="M0 403q96-47 193 0t207 0v139H0Z" fill="#122b3b" opacity=".92"/>
      <path d="M${x} 236v201m-80-21h160M${x - 55} 271l55 166 57-166" fill="none" stroke="#f3dbb1" stroke-width="3" opacity=".32"/>`,
    drama: `
      <circle cx="${x}" cy="141" r="75" fill="${theme.glow}" opacity=".7"/>
      <path d="M74 382V240a126 126 0 0 1 252 0v142Z" fill="${theme.detail}" opacity=".76"/>
      <path d="M126 382V240a74 74 0 0 1 148 0v142Z" fill="#18283b" opacity=".86"/>
      <path d="M0 382q92-48 184 0t216 0v160H0Z" fill="#18283b" opacity=".9"/>
      <path d="M0 431h400M100 306v75m200-75v75M${x} 240v142" fill="none" stroke="#f0d7b1" stroke-width="4" opacity=".44"/>`,
    family: `
      <circle cx="${x}" cy="162" r="72" fill="${theme.glow}" opacity=".87"/>
      <path d="M58 292v-86a50 50 0 0 1 100 0v86Zm172 0v-67a42 42 0 0 1 84 0v67Z" fill="${theme.detail}" opacity=".82"/>
      <path d="M0 352q95-67 190 0t210 0v190H0Z" fill="#174153" opacity=".85"/>
      <g fill="#fff2cb" opacity=".86"><circle cx="${47 + shift}" cy="105" r="6"/><circle cx="${313 - shift}" cy="130" r="5"/><circle cx="240" cy="84" r="4"/></g>
      <path d="M0 425q100-42 200 0t200 0" fill="none" stroke="#91cfbb" stroke-width="9" opacity=".68"/>`,
    fantasy: `
      <circle cx="${x}" cy="${y}" r="67" fill="${theme.glow}" opacity=".75"/>
      <ellipse cx="${x}" cy="${y}" rx="115" ry="33" fill="none" stroke="${theme.detail}" stroke-width="6" transform="rotate(-24 ${x} ${y})" opacity=".88"/>
      <path d="M0 355 69 271l41 50 76-113 67 106 54-66 93 98v196H0Z" fill="#192943" opacity=".9"/>
      <g fill="#fff0c8" opacity=".82"><path d="m61 115 6 14 15 2-11 10 3 15-13-7-13 7 3-15-11-10 15-2z"/><path d="m317 83 5 11 12 2-9 8 2 12-10-6-10 6 2-12-9-8 12-2z"/></g>`,
  }[theme.kind];

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 542" role="img" aria-labelledby="title">
  <title id="title">${escapeXml(`Minh họa nguyên bản cho ${movie.title} - ${movie.genre}`)}</title>
  <defs>
    <linearGradient id="background" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${theme.start}"/>
      <stop offset="1" stop-color="${theme.end}"/>
    </linearGradient>
    <radialGradient id="glow">
      <stop offset="0" stop-color="${theme.glow}" stop-opacity=".3"/>
      <stop offset="1" stop-color="${theme.glow}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="400" height="542" fill="url(#background)"/>
  <circle cx="${x}" cy="${y}" r="210" fill="url(#glow)"/>
  ${art}
  <path d="M0 500q100-22 200 0t200 0" fill="none" stroke="${theme.glow}" stroke-width="2" opacity=".3"/>
  <path d="M24 24h30M24 24v30m322-30h30m0 0v30M24 488v30m0 0h30m292 0h30m0 0v-30" fill="none" stroke="#fff" stroke-width="2" opacity=".3"/>
</svg>`;
}

const lotteMovies = movies.filter((movie) => movie.id.startsWith('lotte-'));
await mkdir(outputDirectory, { recursive: true });

for (const movie of lotteMovies) {
  const fileName = `${movie.id.slice('lotte-'.length)}.svg`;
  await writeFile(path.join(outputDirectory, fileName), createIllustration(movie), 'utf8');
}

console.log(`Generated ${lotteMovies.length} original movie illustrations in public/images/lotte.`);
