// Original piece artwork: chunky, rounded shapes with a thick outline and soft shading.
// Adds CSS classes .pc-wK … .pc-bP for the board, and .m-wK … .m-bP: the same pieces as
// smiling mascots (for bots, avatars and menus). Also sets the faint piece pattern behind the page.
(function () {
const BASE = '<rect x="21" y="78" width="58" height="12" rx="6"/>';
const FOOT = '<path d="M32 80 C35 73 40 69 40 64 H60 C60 69 65 73 68 80 Z"/>';
const COLLAR = '<rect x="31" y="57" width="38" height="8" rx="4"/>';
const SHAPES = {
  P: '<path d="M39 47 C39 60 33 69 26 77 C21 83 24 90 31 90 H69 C76 90 79 83 74 77 C67 69 61 60 61 47 Z"/>' +
     '<rect x="33" y="39" width="34" height="10" rx="5"/><circle cx="50" cy="26" r="14"/>',
  R: '<path d="M32 79 L36 40 H64 L68 79 Z"/>' + BASE +
     '<path d="M26 20 Q26 16 30 16 H36 Q40 16 40 20 V25 H44 V20 Q44 16 48 16 H52 Q56 16 56 20 V25 H60 V20 Q60 16 64 16 H70 Q74 16 74 20 V37 Q74 43 68 43 H32 Q26 43 26 37 Z"/>' +
     '<path d="M36 70 H64" fill="none"/>',
  B: FOOT + BASE +
     '<path d="M50 18 C65 26 71 39 67 50 C65 55 61 58 57 58 H43 C39 58 35 55 33 50 C29 39 35 26 50 18 Z"/>' +
     '<circle cx="50" cy="13" r="6"/>' + COLLAR,
  N: '<path d="M33 80 C32 68 40 61 47 55 C40 56 33 61 26 61 C19 61 16 55 19 49 C25 39 33 31 39 25 L40 12 L49 20 C62 18 77 30 78 48 C79 62 72 71 71 80 Z"/>' + BASE +
     '<circle cx="23" cy="53" r="2" fill="DETAIL" stroke="none"/><path d="M53 23 C64 29 70 42 69 60" fill="none" stroke="DETAIL" stroke-width="3"/>',
  Q: FOOT + BASE +
     '<path d="M31 58 L22 32 L34 46 L36 25 L45 43 L50 20 L55 43 L64 25 L66 46 L78 32 L69 58 Z"/>' +
     '<circle cx="22" cy="30" r="5"/><circle cx="36" cy="23" r="5"/><circle cx="50" cy="17" r="5.5"/><circle cx="64" cy="23" r="5"/><circle cx="78" cy="30" r="5"/>' + COLLAR,
  K: FOOT + BASE +
     '<path d="M46.5 5 H53.5 V12 H60.5 V19 H53.5 V32 H46.5 V19 H39.5 V12 H46.5 Z"/>' +
     '<path d="M33 58 C26 51 20 43 24 35 C28 27 42 26 50 37 C58 26 72 27 76 35 C80 43 74 51 67 58 Z"/>' + COLLAR,
};
// Details only on the plain board pieces (they'd clash with a face).
const PLAIN = {
  B: '<path d="M56 30 L47 42" fill="none" stroke-width="4" stroke="DETAIL"/>',
  N: '<circle cx="40" cy="36" r="3.5" fill="DETAIL" stroke="none"/>',
  K: '<path d="M50 39 V56" fill="none" stroke="DETAIL" stroke-width="3"/>',
};
const FACE_AT = { P: [50, 25], R: [50, 54], B: [50, 45], Q: [50, 49], K: [50, 45] }; // where the eyes go
const PALETTE = {
  w: { hi: '#ffffff', lo: '#d6d1c6', line: '#454240', detail: '#454240', smile: '#454240' },
  b: { hi: '#6e6b69', lo: '#3a3735', line: '#1f1d1b', detail: '#a9a5a1', smile: '#f2eee8' },
};
function face(c, t) {
  const p = PALETTE[c];
  const eye = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="${p.line}" stroke-width="1.6"/><circle cx="${x + r * .2}" cy="${y - r * .15}" r="${r * .5}" fill="#1f1d1b"/><circle cx="${x + r * .35}" cy="${y - r * .4}" r="${r * .18}" fill="#fff"/>`;
  const smile = (x, y, w) => `<path d="M${x - w} ${y} Q${x} ${y + w} ${x + w} ${y}" fill="none" stroke="${p.smile}" stroke-width="2.4" stroke-linecap="round"/>`;
  if (t === 'N') return eye(41, 35, 5) + smile(27, 57, 3.5) + '<circle cx="33" cy="47" r="2.8" fill="#ff8a9b" opacity=".6"/>';
  const [x, y] = FACE_AT[t];
  return eye(x - 6, y, 4) + eye(x + 6, y, 4) + smile(x, y + 6.5, 3.5) +
    `<circle cx="${x - 10.5}" cy="${y + 5.5}" r="2.6" fill="#ff8a9b" opacity=".6"/><circle cx="${x + 10.5}" cy="${y + 5.5}" r="2.6" fill="#ff8a9b" opacity=".6"/>`;
}
function pieceSVG(c, t, mascot) {
  const p = PALETTE[c];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="g" x1="0" y1="0" x2=".7" y2="1">` +
    `<stop offset="0" stop-color="${p.hi}"/><stop offset="1" stop-color="${p.lo}"/></linearGradient></defs>` +
    `<g fill="url(#g)" stroke="${p.line}" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round">` +
    (SHAPES[t] + (mascot ? '' : PLAIN[t] || '')).replaceAll('DETAIL', p.detail) + `</g>${mascot ? face(c, t) : ''}</svg>`;
}
const url = svg => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
const css = [];
for (const c of 'wb') for (const t of 'KQRBNP') {
  css.push(`.pc-${c}${t}{background-image:${url(pieceSVG(c, t, false))}}`);
  css.push(`.m-${c}${t}{background-image:${url(pieceSVG(c, t, true))}}`);
}
const ghost = (t, x, y, deg) => `<g transform="translate(${x} ${y}) rotate(${deg} 50 50)">${SHAPES[t].replaceAll('DETAIL', 'none')}</g>`;
css.push(`body{background-image:${url(`<svg xmlns="http://www.w3.org/2000/svg" width="260" height="260" viewBox="0 0 260 260"><g fill="#fff" opacity=".028">` +
  ghost('N', 10, 15, -14) + ghost('P', 150, 40, 12) + ghost('K', 30, 150, 8) + ghost('R', 160, 165, -10) + `</g></svg>`)}}`);
const style = document.createElement('style');
style.textContent = css.join('\n');
document.head.append(style);
})();
