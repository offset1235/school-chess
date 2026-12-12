// Chess rules, shared by the browser (global functions) and the server (require).
(function (root) {
// Board: 64 chars, index = row*8 + col, row 0 = rank 8. Uppercase = white, "." = empty.
const START = 'rnbqkbnrpppppppp' + '.'.repeat(32) + 'PPPPPPPPRNBQKBNR';
const newState = () => ({ b: [...START], turn: 'w', cr: 'KQkq', ep: -1, hm: 0, last: null });
const col = p => p === '.' ? null : p === p.toUpperCase() ? 'w' : 'b';
const other = c => c === 'w' ? 'b' : 'w';
const R = s => s >> 3, C = s => s & 7;
const sqName = s => 'abcdefgh'[C(s)] + (8 - R(s));
const DIAG = [[1,1],[1,-1],[-1,1],[-1,-1]], ORTH = [[1,0],[-1,0],[0,1],[0,-1]], KING = [...DIAG, ...ORTH];
const KNIGHT = [[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]];
const on = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;

// Moves ignoring self-check.
function pseudo(st, sq) {
  const b = st.b, p = b[sq], me = col(p), t = p.toLowerCase(), r = R(sq), c = C(sq), out = [];
  const ray = (dirs, slide) => {
    for (const [dr, dc] of dirs)
      for (let rr = r + dr, cc = c + dc; on(rr, cc); rr += dr, cc += dc) {
        const to = rr * 8 + cc;
        if (b[to] === '.' || col(b[to]) !== me) out.push({ from: sq, to });
        if (b[to] !== '.' || !slide) break;
      }
  };
  if (t === 'p') {
    const d = me === 'w' ? -1 : 1;
    for (const dc of [-1, 1]) {
      const cc = c + dc, to = (r + d) * 8 + cc;
      if (cc < 0 || cc > 7) continue;
      if (b[to] !== '.' && col(b[to]) !== me) out.push({ from: sq, to });
      else if (to === st.ep) out.push({ from: sq, to, ep: true });
    }
    if (b[sq + 8 * d] === '.') {
      out.push({ from: sq, to: sq + 8 * d });
      if (r === (me === 'w' ? 6 : 1) && b[sq + 16 * d] === '.') out.push({ from: sq, to: sq + 16 * d });
    }
  }
  if (t === 'n') ray(KNIGHT, false);
  if (t === 'k') ray(KING, false);
  if (t === 'b' || t === 'q') ray(DIAG, true);
  if (t === 'r' || t === 'q') ray(ORTH, true);
  if (t === 'k' && sq === (me === 'w' ? 60 : 4)) {
    const opp = other(me), [K, Q] = me === 'w' ? 'KQ' : 'kq';
    const safe = (...s) => s.every(x => !attacked(b, x, opp));
    if (st.cr.includes(K) && b[sq + 1] === '.' && b[sq + 2] === '.' && safe(sq, sq + 1, sq + 2))
      out.push({ from: sq, to: sq + 2, castle: sq + 3 });
    if (st.cr.includes(Q) && b[sq - 1] === '.' && b[sq - 2] === '.' && b[sq - 3] === '.' && safe(sq, sq - 1, sq - 2))
      out.push({ from: sq, to: sq - 2, castle: sq - 4 });
  }
  return out;
}

// Is square sq attacked by color `by`? Looks outward from sq.
function attacked(b, sq, by) {
  const r = R(sq), c = C(sq);
  const is = (rr, cc, kinds) => { if (!on(rr, cc)) return false; const p = b[rr * 8 + cc]; return p !== '.' && col(p) === by && kinds.includes(p.toLowerCase()); };
  const pr = by === 'w' ? r + 1 : r - 1;
  if (is(pr, c - 1, 'p') || is(pr, c + 1, 'p')) return true;
  if (KNIGHT.some(([dr, dc]) => is(r + dr, c + dc, 'n'))) return true;
  if (KING.some(([dr, dc]) => is(r + dr, c + dc, 'k'))) return true;
  for (const [dirs, kinds] of [[DIAG, 'bq'], [ORTH, 'rq']])
    for (const [dr, dc] of dirs)
      for (let rr = r + dr, cc = c + dc; on(rr, cc); rr += dr, cc += dc) {
        const p = b[rr * 8 + cc];
        if (p === '.') continue;
        if (col(p) === by && kinds.includes(p.toLowerCase())) return true;
        break;
      }
  return false;
}

const isPromo = (st, m) => st.b[m.from].toLowerCase() === 'p' && (R(m.to) === 0 || R(m.to) === 7);

function play(st, m) {
  const b = [...st.b], p = b[m.from], pawn = p.toLowerCase() === 'p', cap = b[m.to] !== '.';
  b[m.to] = p; b[m.from] = '.';
  if (m.ep) b[m.to + (col(p) === 'w' ? 8 : -8)] = '.';
  if (m.castle != null) { b[(m.from + m.to) / 2] = b[m.castle]; b[m.castle] = '.'; }
  if (pawn && (R(m.to) === 0 || R(m.to) === 7)) b[m.to] = col(p) === 'w' ? (m.promo || 'q').toUpperCase() : (m.promo || 'q');
  const lose = { 60: 'KQ', 4: 'kq', 63: 'K', 56: 'Q', 7: 'k', 0: 'q' };
  let cr = st.cr;
  for (const s of [m.from, m.to]) if (lose[s]) cr = cr.replace(new RegExp(`[${lose[s]}]`, 'g'), '');
  const ep = pawn && Math.abs(m.to - m.from) === 16 ? (m.from + m.to) / 2 : -1;
  return { b, turn: other(st.turn), cr, ep, hm: pawn || cap || m.ep ? 0 : st.hm + 1, last: [m.from, m.to] };
}

const kingSq = (st, c) => st.b.indexOf(c === 'w' ? 'K' : 'k');
const inCheck = st => attacked(st.b, kingSq(st, st.turn), other(st.turn));
function legal(st) {
  const out = [];
  for (let i = 0; i < 64; i++)
    if (col(st.b[i]) === st.turn)
      for (const m of pseudo(st, i)) {
        const n = play(st, m);
        if (!attacked(n.b, kingSq(n, st.turn), n.turn)) out.push(m);
      }
  return out;
}

// Standard algebraic notation, e.g. Nbd7, exd5, O-O, e8=Q#
function san(st, m) {
  const p = st.b[m.from], t = p.toLowerCase(), cap = st.b[m.to] !== '.' || m.ep;
  let s;
  if (m.castle != null) s = m.to > m.from ? 'O-O' : 'O-O-O';
  else if (t === 'p') s = (cap ? 'abcdefgh'[C(m.from)] + 'x' : '') + sqName(m.to) + (isPromo(st, m) ? '=' + (m.promo || 'q').toUpperCase() : '');
  else {
    const twins = legal(st).filter(x => x.to === m.to && x.from !== m.from && st.b[x.from] === p);
    const dis = !twins.length ? '' : !twins.some(x => C(x.from) === C(m.from)) ? 'abcdefgh'[C(m.from)]
      : !twins.some(x => R(x.from) === R(m.from)) ? String(8 - R(m.from)) : sqName(m.from);
    s = t.toUpperCase() + dis + (cap ? 'x' : '') + sqName(m.to);
  }
  const n = play(st, m);
  return s + (inCheck(n) ? (legal(n).length ? '+' : '#') : '');
}

// UCI notation ("e2e4", "e7e8q"), used by Stockfish and the server.
const uci = (st, m) => sqName(m.from) + sqName(m.to) + (isPromo(st, m) ? m.promo || 'q' : '');
function fromUci(st, u) {
  const m = legal(st).find(m => sqName(m.from) + sqName(m.to) === String(u).slice(0, 4));
  if (!m) return null;
  return isPromo(st, m) ? { ...m, promo: u[4] && 'qrbn'.includes(u[4]) ? u[4] : 'q' } : m;
}
// Replays a list of UCI moves. Returns null if any move is illegal.
function replay(moves) {
  const states = [newState()], sans = [];
  for (const u of moves) {
    const st = states[states.length - 1], m = fromUci(st, u);
    if (!m) return null;
    sans.push(san(st, m));
    states.push(play(st, m));
  }
  return { states, sans };
}

function toFen(st, fullmove = 1) {
  let s = '';
  for (let r = 0; r < 8; r++) {
    let empty = 0;
    for (let c = 0; c < 8; c++) {
      const p = st.b[r * 8 + c];
      if (p === '.') empty++; else { if (empty) s += empty; empty = 0; s += p; }
    }
    if (empty) s += empty;
    if (r < 7) s += '/';
  }
  return `${s} ${st.turn} ${st.cr || '-'} ${st.ep < 0 ? '-' : sqName(st.ep)} ${st.hm} ${fullmove}`;
}

// Game result for a list of states (needs the history for threefold repetition), or null.
function result(states) {
  const st = states[states.length - 1], key = s => s.b.join('') + s.turn + s.cr + s.ep;
  if (!legal(st).length) {
    if (!inCheck(st)) return { title: 'Draw', text: 'by stalemate' };
    const win = other(st.turn);
    return { title: (win === 'w' ? 'White' : 'Black') + ' Won', text: 'by checkmate', win };
  }
  if (st.hm >= 100) return { title: 'Draw', text: 'by 50-move rule' };
  if (states.filter(s => key(s) === key(st)).length >= 3) return { title: 'Draw', text: 'by repetition' };
  const rest = st.b.filter(p => p !== '.' && p.toLowerCase() !== 'k');
  if (!rest.length || (rest.length === 1 && 'nb'.includes(rest[0].toLowerCase()))) return { title: 'Draw', text: 'by insufficient material' };
  return null;
}

const api = { START, newState, col, other, R, C, sqName, legal, play, inCheck, kingSq, isPromo, san, uci, fromUci, replay, toFen, result };
if (typeof module === 'object' && module.exports) module.exports = api; else Object.assign(root, api);
})(this);
