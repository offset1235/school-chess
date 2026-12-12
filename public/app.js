// School Chess UI: board, bot characters (Stockfish), online games (see server.js), sounds and effects.
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const wait = ms => new Promise(ok => setTimeout(ok, ms));
const pick = a => a[Math.random() * a.length | 0];

// ---------- icons (drawn here, no icon font) ----------
const ICONS = {
  play: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  bot: '<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 8V5"/><circle cx="12" cy="4" r="1.2"/><path d="M9 13v1M15 13v1M9.5 17h5"/>',
  friend: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><circle cx="17" cy="9" r="2.5"/><path d="M17.5 14c2.5.2 4 2 4 5"/>',
  back: '<path d="M15 18l-6-6 6-6"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  flag: '<path d="M5 21V4M5 4h12l-2.5 4.5L17 13H5"/>',
  flip: '<path d="M7 20V4M7 4 4 7M7 4l3 3M17 4v16M17 20l-3-3M17 20l3-3"/>',
  bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3z"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  dice: '<rect x="4" y="4" width="16" height="16" rx="3.5"/><g fill="currentColor" stroke="none"><circle cx="9" cy="9" r="1.4"/><circle cx="15" cy="15" r="1.4"/><circle cx="15" cy="9" r="1.4"/><circle cx="9" cy="15" r="1.4"/></g>',
  draw: '<path d="M6 19 18 5"/><path d="M5 5h2.5v6"/><path d="M14.5 14h4.5l-4.5 5h4.5"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
  again: '<path d="M4 12a8 8 0 0 1 14-5.3L20 9M20 4v5h-5"/><path d="M20 12a8 8 0 0 1-14 5.3L4 15M4 20v-5h5"/>',
};
const icon = n => `<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n]}</svg>`;
$$('[data-icon]').forEach(el => el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon)));

// ---------- bot characters ----------
// random: chance of a random move; elo uses Stockfish's strength limit (it can't go below 1320).
const BOTS = [
  { name: 'Pip', piece: 'P', rating: 250, color: '#5fb4f0', hello: "Hi, I'm Pip! I'm still learning how the pieces move.", random: .55, skill: 0, go: 'depth 1' },
  { name: 'Nell', piece: 'N', rating: 600, color: '#f5a524', hello: 'I love jumping my knights over everything!', random: .28, skill: 0, go: 'depth 2' },
  { name: 'Bo', piece: 'B', rating: 1000, color: '#a77bf3', hello: "I'm sneaky on the diagonals. Watch out!", random: .1, skill: 3, go: 'depth 5' },
  { name: 'Rory', piece: 'R', rating: 1400, color: '#ef6b5b', hello: 'Strong and steady. Protect your back rank!', elo: 1400, go: 'movetime 600' },
  { name: 'Quinn', piece: 'Q', rating: 1900, color: '#3fbf86', hello: 'Fast, fierce and full of tricks.', elo: 1900, go: 'movetime 900' },
  { name: 'Max', piece: 'K', rating: 3000, color: '#e9b824', hello: "I'm the champion. Can anyone beat me?", go: 'movetime 1500' },
];
const SAY = {
  ouch: ['Ouch!', 'Hey, that was mine!', 'Nice capture!', 'Oh no, my piece!'],
  gotcha: ['Gotcha!', 'Yum, thanks!', 'Did you see that coming?', 'Mine now!'],
  check: ['Check!', 'Watch your king!', 'Careful now!'],
  botWon: ['Good game! Want to try again?', 'Checkmate! You played well.'],
  botLost: ['Wow, you beat me!', 'Amazing! You win!', 'Great game, champ!'],
  draw: ['A draw! Nobody wins.', 'We are evenly matched!'],
};

// ---------- you ----------
const ADJ = ['Brave', 'Clever', 'Speedy', 'Happy', 'Mighty', 'Sneaky', 'Lucky', 'Jolly', 'Cosmic', 'Fuzzy', 'Sunny', 'Witty'];
const ANIMALS = ['Otter', 'Panda', 'Fox', 'Koala', 'Tiger', 'Penguin', 'Owl', 'Dolphin', 'Llama', 'Badger', 'Turtle', 'Falcon'];
const funName = () => pick(ADJ) + ' ' + pick(ANIMALS);
const hex = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => b.toString(16).padStart(2, '0')).join('');
const store = (k, v) => { try { localStorage[k] = v; } catch {} return v; };
const stored = k => { try { return localStorage[k]; } catch { return undefined; } };
const me = { id: stored('chessId') || store('chessId', hex(16)), name: stored('chessName') || store('chessName', funName()) };
const settings = { eval: stored('chessEval') !== '0', sound: stored('chessSound') !== '0' };
const COLORS = ['#ef6b5b', '#f5a524', '#3fbf86', '#5fb4f0', '#a77bf3', '#e86fb0'];
const nameColor = n => COLORS[[...n].reduce((h, ch) => h * 31 + ch.charCodeAt(0) >>> 0, 7) % COLORS.length];
const esc = s => String(s).replace(/[&<>"']/g, ch => `&#${ch.charCodeAt(0)};`);

// ---------- game state ----------
// game: { mode: 'bot' | 'online', myColor, moves (UCI), states, sans, over, ... } or null on the start screen
let game = null, sel = -1, promoMove = null, hint = null, wantHint = false, anim = null, drag = null, rstart = -1;
let flipped = false, hideOver = false, thinking = false, botGen = 0, es = null, confirmResign = 0;
const marks = new Set(), arrows = new Set();
const IDLE = { states: [newState()], moves: [], sans: [] };
const cur = () => (game || IDLE).states.at(-1);
const fenNow = () => toFen(cur(), Math.floor(game.moves.length / 2) + 1);
const canMove = () => game && !game.over && !thinking && game.myColor === cur().turn && (game.mode === 'bot' || (game.joined.w && game.joined.b));
const inProgress = () => game && !game.over && (game.mode === 'bot' ? game.moves.length > 0 : game.started);

// ---------- panels ----------
function show(panel) {
  $$('[data-panel]').forEach(p => p.hidden = p.dataset.panel !== panel);
  $$('.nav-btn').forEach(b => b.classList.toggle('on', b.dataset.go === (panel === 'search' ? 'menu' : panel)));
  if (panel === 'bots') renderBots();
}
function leave() {
  if (game?.mode === 'online') {
    if (!game.started) api('cancel/' + game.code).catch(() => {});
    es?.close(); es = null;
  }
  botGen++; thinking = false; game = null; flipped = false;
  resetView();
  history.replaceState(null, '', '/');
  $('#invite').hidden = true;
  render();
}
function resetView() { sel = -1; promoMove = null; hint = null; wantHint = false; anim = null; hideOver = false; marks.clear(); arrows.clear(); }
$$('[data-go]').forEach(b => b.onclick = () => {
  if (inProgress()) return toast('Finish or resign your game first');
  leave(); show(b.dataset.go);
});
$$('[data-back]').forEach(b => b.onclick = () => { leave(); show('menu'); });

let toastTimer;
function toast(text) {
  $('#toast').textContent = text; $('#toast').hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => $('#toast').hidden = true, 2800);
}
let bubbleTimer;
function say(text) {
  $('#bubble').textContent = text; $('#bubble').hidden = false;
  $('#bubble').style.animation = 'none'; $('#bubble').offsetWidth; $('#bubble').style.animation = '';
  clearTimeout(bubbleTimer); bubbleTimer = setTimeout(() => $('#bubble').hidden = true, 3200);
}

// ---------- start screen ----------
$('#name').value = me.name;
$('#name').onchange = () => { me.name = store('chessName', $('#name').value.replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 16) || funName()); $('#name').value = me.name; render(); };
$('#dice').onclick = () => { $('#name').value = funName(); $('#name').onchange(); };
$('#goBots').onclick = () => show('bots');
$('#goFriend').onclick = () => show('friend');
$('#goOnline').onclick = async () => {
  try { const r = await api('quick'); connect(r.code); show('search'); } catch (e) { toast(e.message); }
};
$('#cancelSearch').onclick = () => { leave(); show('menu'); };

// ---------- bots ----------
let botPick = BOTS[1], colorPick = 'r';
const botAvatar = b => `<div class="avatar" style="--bc:${b.color}"><i class="pc m-w${b.piece}"></i></div>`;
// People get a smiling piece too, picked (and coloured) from their name so it stays the same.
const hash = s => [...s].reduce((h, ch) => h * 31 + ch.charCodeAt(0) >>> 0, 7);
const personAvatar = name => `<div class="avatar" style="--bc:${nameColor(name)}"><i class="pc m-${hash(name) % 2 ? 'b' : 'w'}${'PNBRQK'[hash(name) % 6]}"></i></div>`;
function renderBots() {
  $('#botHero').innerHTML = `${botAvatar(botPick).replace('avatar', 'avatar big')}
    <div><h2>${botPick.name}<span class="sub">(${botPick.rating})</span></h2><div class="speech">${botPick.hello}</div></div>`;
  $('#botGrid').innerHTML = BOTS.map((b, i) => `<button class="bot-tile ${b === botPick ? 'on' : ''}" data-bot="${i}" style="--bc:${b.color}">${botAvatar(b)}${medals.has(b.name) ? '<span class="medal got" title="You beat this bot!"></span>' : ''}${b.name}<small>${b.rating}</small></button>`).join('');
  $$('[data-color]').forEach(b => b.classList.toggle('on', b.dataset.color === colorPick));
}
$('#botGrid').onclick = e => { const t = e.target.closest('[data-bot]'); if (t) { botPick = BOTS[t.dataset.bot]; renderBots(); } };
$('#colorPick').onclick = e => { const t = e.target.closest('[data-color]'); if (t) { colorPick = t.dataset.color; renderBots(); } };
$('#playBot').onclick = () => startBot(botPick, colorPick === 'r' ? pick(['w', 'b']) : colorPick);

function startBot(bot, color) {
  leave();
  game = { mode: 'bot', bot, myColor: color, moves: [], states: [newState()], sans: [], over: null };
  flipped = color === 'b';
  dropIn = true;
  show('game'); sound('start'); render();
  say(bot.hello);
  maybeBot(); analyse();
}

// ---------- Stockfish (runs in the browser, in a Web Worker) ----------
function makeEngine() {
  const w = new Worker('stockfish/stockfish-19-lite-single.js'), subs = new Set();
  w.onmessage = e => { const line = String(e.data); subs.forEach(f => f(line)); };
  const until = (test, each) => new Promise(ok => { const f = l => { each?.(l); if (test(l)) { subs.delete(f); ok(l); } }; subs.add(f); });
  const send = c => w.postMessage(c);
  const ready = until(l => l === 'uciok');
  send('uci');
  return { send, until, ready };
}
let botEngine;
async function engineMove(fen, bot) {
  botEngine ??= makeEngine();
  await botEngine.ready;
  botEngine.send(`setoption name UCI_LimitStrength value ${!!bot.elo}`);
  if (bot.elo) botEngine.send(`setoption name UCI_Elo value ${bot.elo}`);
  botEngine.send(`setoption name Skill Level value ${bot.skill ?? 20}`);
  botEngine.send('position fen ' + fen);
  botEngine.send('go ' + bot.go);
  return (await botEngine.until(l => l.startsWith('bestmove'))).split(' ')[1];
}
async function chooseBotMove(st, bot, fen) {
  const moves = legal(st);
  if (Math.random() < (bot.random || 0)) return uci(st, pick(moves));
  const best = await Promise.race([engineMove(fen, bot), wait(10000)]); // never hang if the engine fails to load
  return best && fromUci(st, best) ? best : uci(st, pick(moves));
}
async function maybeBot() {
  if (game?.mode !== 'bot' || game.over || cur().turn === game.myColor) return;
  const g = ++botGen, st = cur();
  thinking = true; render();
  const [u] = await Promise.all([chooseBotMove(st, game.bot, fenNow()), wait(450 + Math.random() * 500)]);
  if (g !== botGen) return;
  thinking = false;
  const m = fromUci(st, u), capture = st.b[m.to] !== '.' || m.ep;
  pushMove(m, true);
  if (game.over) return;
  if (inCheck(cur())) say(pick(SAY.check));
  else if (capture && Math.random() < .5) say(pick(SAY.gotcha));
  analyse();
}

// Live analysis for the "who's winning" bar and hints (bot games only, never online).
const ev = { eng: null, busy: false, job: null, score: null, best: null, fen: null };
function analyse() {
  if (game?.mode !== 'bot' || game.over || cur().turn !== game.myColor) { ev.job = null; if (ev.busy) ev.eng.send('stop'); return; }
  ev.eng ??= makeEngine();
  ev.job = { fen: fenNow(), turn: cur().turn };
  if (ev.busy) ev.eng.send('stop'); else runAnalysis();
}
async function runAnalysis() {
  const job = ev.job; ev.job = null;
  if (!job) return;
  ev.busy = true;
  await ev.eng.ready;
  ev.eng.send('position fen ' + job.fen);
  ev.eng.send('go depth 16');
  await ev.eng.until(l => l.startsWith('bestmove'), l => { if (!ev.job && l.startsWith('info') && l.includes(' pv ')) onInfo(l, job); });
  ev.busy = false;
  runAnalysis();
}
function onInfo(line, job) {
  const sc = line.match(/score (cp|mate) (-?\d+)/), pv = line.match(/ pv (\S+)/), depth = +(line.match(/ depth (\d+)/)?.[1] || 0);
  if (!sc || !pv || !game || job.fen !== fenNow()) return;
  ev.score = { type: sc[1], val: +sc[2] * (job.turn === 'w' ? 1 : -1) }; // from white's side
  ev.best = pv[1]; ev.fen = job.fen;
  showEval();
  if (wantHint && depth >= 10) showHint();
}
function showHint() {
  if (!canMove()) return;
  if (ev.fen !== fenNow() || !ev.best) { wantHint = true; return toast('Thinking of a good move…'); }
  const m = fromUci(cur(), ev.best);
  wantHint = false; hint = m && [m.from, m.to];
  render();
}
function showEval() {
  const on = game?.mode === 'bot' && settings.eval;
  $('#evalbar').classList.toggle('off', !on);
  if (!on) return;
  let pct = 50, label = '0.0', whiteAhead = true;
  if (game.over) { pct = game.over.win === 'w' ? 100 : game.over.win === 'b' ? 0 : 50; label = game.over.win ? (game.over.win === 'w' ? '1-0' : '0-1') : '½'; whiteAhead = game.over.win !== 'b'; }
  else if (ev.score?.type === 'mate') { whiteAhead = ev.score.val > 0; pct = whiteAhead ? 100 : 0; label = 'M' + Math.abs(ev.score.val); }
  else if (ev.score) { pct = 100 / (1 + Math.exp(-ev.score.val / 250)); label = Math.abs(ev.score.val / 100).toFixed(1); whiteAhead = ev.score.val >= 0; }
  $('#evalW').style.height = Math.min(96, Math.max(4, pct)) + '%';
  $('#evalTxt').textContent = label;
  $('#evalTxt').className = whiteAhead ? 'w' : 'b';
}

// ---------- online games ----------
async function api(path, data = {}) {
  const r = await fetch('/api/' + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ player: me.id, name: me.name, ...data }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Something went wrong. Is the server running?');
  return j;
}
function connect(code) {
  leave();
  game = { mode: 'online', code, myColor: null, moves: [], states: [newState()], sans: [], over: null, names: {}, joined: {}, online: {}, rematch: {}, started: false, gameNo: 0 };
  history.replaceState(null, '', '/?room=' + code);
  listen(code);
}
function listen(code) {
  es?.close();
  es = new EventSource(`/api/events/${code}?player=${me.id}`);
  es.onmessage = e => onSnapshot(JSON.parse(e.data));
  es.onerror = () => { if (es?.readyState === EventSource.CLOSED) toast('Lost connection to the game'); };
}
function onSnapshot(s) {
  if (game?.mode !== 'online' || game.code !== s.code) return;
  const prev = game.moves, newRound = s.game !== game.gameNo, wasOver = game.over;
  Object.assign(game, { myColor: s.you, names: s.names, joined: s.joined, online: s.online, over: s.over, drawOffer: s.drawOffer, rematch: s.rematch, gameNo: s.game });
  const myPendingMissing = game.pending && s.moves.length === prev.length - 1; // our move is still on its way
  if ((newRound || s.moves.join() !== prev.join()) && !myPendingMissing) {
    const r = replay(s.moves);
    if (!r) return;
    const oneMore = !newRound && s.moves.length === prev.length + 1 && prev.every((u, i) => u === s.moves[i]);
    Object.assign(game, { moves: s.moves, states: r.states, sans: r.sans });
    if (newRound) { resetView(); flipped = s.you === 'b'; dropIn = true; if (game.started) sound('start'); }
    if (oneMore) { const st = r.states.at(-2), m = fromUci(st, s.moves.at(-1)); anim = { ...m, slide: true }; fxQueue = [st, m]; moveSound(st, m); }
    sel = -1; promoMove = null; hint = null;
  }
  if (!game.started && s.joined.w && s.joined.b) { game.started = true; flipped = s.you === 'b'; dropIn = true; show('game'); sound('joined'); }
  if (game.over && !wasOver) endGame();
  render();
}
$('#createLink').onclick = async () => {
  try {
    const r = await api('create');
    connect(r.code);
    $('#invite').hidden = false;
    $('#inviteCode').textContent = r.code;
    $('#inviteLink').value = `${location.origin}/?room=${r.code}`;
  } catch (e) { toast(e.message); }
};
$('#copyLink').onclick = async () => {
  try { await navigator.clipboard.writeText($('#inviteLink').value); }
  catch { $('#inviteLink').select(); document.execCommand('copy'); } // clipboard API needs https; this works on plain http
  toast('Link copied! Send it to your friend.');
};
$('#joinForm').onsubmit = e => { e.preventDefault(); joinRoom($('#codeInput').value); };
async function joinRoom(code) {
  code = code.trim().toUpperCase();
  if (!code) return;
  try { await api('join/' + code); connect(code); }
  catch (e) { toast(e.message); history.replaceState(null, '', '/'); }
}

// ---------- making moves ----------
function pushMove(m, animate) {
  const st = cur();
  game.sans.push(san(st, m));
  game.moves = [...game.moves, uci(st, m)];
  game.states.push(play(st, m));
  anim = { ...m, slide: animate }; fxQueue = [st, m];
  sel = -1; promoMove = null; hint = null; wantHint = false; marks.clear(); arrows.clear();
  moveSound(st, m);
  if (game.mode === 'bot') { game.over = result(game.states); if (game.over) endGame(); }
  render();
}
function userMove(m, dragged) {
  if (isPromo(cur(), m) && !m.promo) { promoMove = { ...m, dragged }; return render(); }
  const st = cur();
  pushMove(m, !dragged);
  if (game.mode === 'online') {
    const u = game.moves.at(-1), g = game;
    g.pending = u;
    api('move/' + g.code, { uci: u, ply: g.moves.length - 1 })
      .catch(e => { toast(e.message); if (game === g) listen(g.code); }) // the server's copy wins; reconnecting resends it
      .finally(() => g.pending = null);
  } else {
    if ((st.b[m.to] !== '.' || m.ep) && Math.random() < .5) say(pick(SAY.ouch));
    maybeBot(); analyse();
  }
}
function endGame() {
  const o = game.over, won = o.win && o.win === game.myColor, lost = o.win && game.myColor && o.win !== game.myColor;
  botGen++; thinking = false; hideOver = false; confirmResign = 0;
  game.newMedal = won && game.mode === 'bot' && !medals.has(game.bot.name);
  if (game.newMedal) { medals.add(game.bot.name); store('chessMedals', JSON.stringify([...medals])); renderMedals(); }
  sound(game.newMedal ? 'medal' : won ? 'win' : lost ? 'lose' : 'draw');
  if (won) confetti();
  if (game.mode === 'bot') say(pick(won ? SAY.botLost : lost ? SAY.botWon : SAY.draw));
  render();
}

// ---------- game controls ----------
function controls() {
  if (!game) return '';
  const b = (id, ic, label, extra = '') => `<button class="ctl ${extra}" data-act="${id}" title="${label}">${icon(ic)}<span>${label}</span></button>`;
  if (game.over) return b('flip', 'flip', 'Flip') + `<button class="ctl go" data-act="rematch">${icon('again')}Rematch</button>` + `<button class="ctl go" data-act="new">New Game</button>`;
  const resign = b('resign', 'flag', confirmResign ? 'Sure?' : 'Resign', confirmResign ? 'confirm' : '');
  if (game.mode === 'bot') return b('hint', 'bulb', 'Hint', hint ? 'on' : '') + b('undo', 'undo', 'Takeback') + b('flip', 'flip', 'Flip') + resign;
  return b('draw', 'draw', game.drawOffer === game.myColor ? 'Offered' : 'Draw') + b('flip', 'flip', 'Flip') + resign;
}
$('#controls').onclick = e => {
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (act === 'flip') { flipped = !flipped; render(); }
  if (act === 'hint') hint ? (hint = null, render()) : showHint();
  if (act === 'undo') takeback();
  if (act === 'resign') resign();
  if (act === 'draw' && game.drawOffer !== game.myColor) api('draw/' + game.code).then(() => toast('Draw offered')).catch(err => toast(err.message));
  if (act === 'rematch') rematch();
  if (act === 'new') { leave(); show('menu'); }
};
function takeback() {
  if (game?.mode !== 'bot' || !game.moves.length) return;
  botGen++; thinking = false;
  do { game.moves = game.moves.slice(0, -1); game.states.pop(); game.sans.pop(); } while (game.moves.length && cur().turn !== game.myColor);
  resetView(); render(); maybeBot(); analyse();
}
function resign() {
  if (!confirmResign) { confirmResign = setTimeout(() => { confirmResign = 0; render(); }, 3000); return render(); }
  clearTimeout(confirmResign); confirmResign = 0;
  if (game.mode === 'online') return api('resign/' + game.code).catch(e => toast(e.message));
  const win = other(game.myColor);
  game.over = { title: (win === 'w' ? 'White' : 'Black') + ' Won', text: 'by resignation', win };
  endGame();
}
function rematch() {
  if (game.mode === 'bot') return startBot(game.bot, other(game.myColor));
  api('rematch/' + game.code).then(render).catch(e => toast(e.message));
}
$('#rematch').onclick = rematch;
$('#newGame').onclick = () => { leave(); show('menu'); };
$('#closeOver').onclick = () => { hideOver = true; render(); };
$('#banner').onclick = e => {
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (act) api(act + '/' + game.code).catch(err => toast(err.message));
};
function toggle(id, key) {
  $(id).setAttribute('aria-checked', settings[key]);
  $(id).onclick = () => { settings[key] = !settings[key]; store('chess' + key[0].toUpperCase() + key.slice(1), settings[key] ? '1' : '0'); $(id).setAttribute('aria-checked', settings[key]); showEval(); };
}
toggle('#evalSwitch', 'eval'); toggle('#soundSwitch', 'sound');

// ---------- board input: left = move (click or drag), right = mark squares and draw arrows ----------
const sqAt = (x, y) => { const el = document.elementFromPoint(x, y)?.closest('#board [data-sq]'); return el ? +el.dataset.sq : -1; };
const targets = () => sel < 0 || !canMove() ? [] : legal(cur()).filter(m => m.from === sel);
function click(sq) {
  if (!canMove()) return;
  const m = targets().find(m => m.to === sq);
  if (m) return userMove(m, false);
  sel = col(cur().b[sq]) === cur().turn && sq !== sel ? sq : -1;
  render();
  $(`#board [data-sq="${sq}"]`)?.focus();
}
$('#board').addEventListener('contextmenu', e => e.preventDefault());
$('#board').addEventListener('pointerdown', e => {
  const sq = sqAt(e.clientX, e.clientY);
  if (sq < 0) return;
  e.preventDefault();
  if (e.button === 2) { rstart = sq; return; }
  if (e.button !== 0) return;
  if (marks.size || arrows.size) { marks.clear(); arrows.clear(); render(); }
  if (!canMove()) return;
  if (targets().some(m => m.to === sq) || col(cur().b[sq]) !== cur().turn) return click(sq);
  const wasSel = sel === sq;
  sel = sq; render();
  const ghost = document.createElement('div');
  ghost.className = `ghost pc pc-${cur().turn}${cur().b[sq].toUpperCase()}`;
  ghost.style.left = e.clientX + 'px'; ghost.style.top = e.clientY + 'px';
  document.body.append(ghost);
  $(`#board [data-sq="${sq}"]`).classList.add('dragging');
  drag = { sq, wasSel, ghost };
});
addEventListener('pointermove', e => { if (drag) { drag.ghost.style.left = e.clientX + 'px'; drag.ghost.style.top = e.clientY + 'px'; } });
addEventListener('pointerup', e => {
  if (e.button === 2 && rstart >= 0) {
    const to = sqAt(e.clientX, e.clientY), set = to === rstart ? marks : arrows, k = to === rstart ? to : `${rstart}-${to}`;
    if (to >= 0) set.has(k) ? set.delete(k) : set.add(k);
    rstart = -1; render();
    return;
  }
  if (!drag) return;
  const { sq, wasSel, ghost } = drag;
  drag = null; ghost.remove();
  const to = sqAt(e.clientX, e.clientY), m = targets().find(m => m.to === to);
  if (m) return userMove(m, true);
  if (to === sq && wasSel) sel = -1;
  render();
});
$('#board').addEventListener('click', e => { if (e.detail === 0) click(+e.target.closest('[data-sq]').dataset.sq); }); // keyboard
$('#promo').onclick = e => {
  const t = e.target.closest('[data-promo]')?.dataset.promo;
  const m = promoMove; promoMove = null;
  if (t) userMove({ ...m, promo: t }, m.dragged); else render();
};

// ---------- drawing ----------
const NAME = { k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' };
const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const pc = p => `pc-${col(p)}${p.toUpperCase()}`;
const disp = sq => flipped ? 63 - sq : sq;
const center = sq => [C(disp(sq)) + .5, R(disp(sq)) + .5];

// Arrow like chess.com: thin shaft, wide head, L-shaped for knight jumps. Units are squares.
function arrow(from, to, color) {
  const [x1, y1] = center(from), [x2, y2] = center(to), dx = x2 - x1, dy = y2 - y1;
  const pts = Math.abs(dx * dy) === 2 ? [[x1, y1], Math.abs(dx) > Math.abs(dy) ? [x2, y1] : [x1, y2], [x2, y2]] : [[x1, y1], [x2, y2]];
  const [px, py] = pts.at(-2), len = Math.hypot(x2 - px, y2 - py), ux = (x2 - px) / len, uy = (y2 - py) / len;
  const HEAD = .34, HALF = .2, SHAFT = .15, TIP = .12; // tip stops a little short of the square's center
  const tx = x2 - ux * TIP, ty = y2 - uy * TIP, bx = tx - ux * HEAD, by = ty - uy * HEAD;
  const shaft = [...pts.slice(0, -1), [bx, by]].map(p => p.join(',')).join(' ');
  return `<polyline points="${shaft}" fill="none" stroke="${color}" stroke-width="${SHAFT}" stroke-linejoin="round"/>` +
    `<polygon points="${tx},${ty} ${bx - uy * HALF},${by + ux * HALF} ${bx + uy * HALF},${by - ux * HALF}" fill="${color}"/>`;
}

function player(c) {
  if (!game) return { name: c === 'w' ? me.name : 'Opponent', avatar: c === 'w' ? personAvatar(me.name) : `<div class="avatar"><i class="pc m-bP"></i></div>` };
  if (game.mode === 'bot' && c !== game.myColor) {
    const b = game.bot;
    return { name: b.name, sub: `(${b.rating})`, avatar: botAvatar(b), pill: thinking ? 'Thinking<span class="dots"></span>' : 'Bot' };
  }
  const name = game.mode === 'bot' ? me.name : game.names[c] || 'Waiting…';
  const offline = game.mode === 'online' && game.joined[c] && !game.online[c];
  return { name, sub: c === game.myColor ? '(you)' : '', avatar: game.joined?.[c] === false ? '<div class="avatar"><i class="pc m-bP"></i></div>' : personAvatar(name),
    tag: offline ? 'offline' : '', pill: c === game.myColor ? 'Your turn' : 'Their turn' };
}
function barHTML(c, active) {
  const st = cur(), p = player(c);
  const taken = [...'qrbnp'].flatMap(t => { // pieces this side has captured
    const x = c === 'w' ? t : t.toUpperCase();
    return Array(Math.max(0, [...START].filter(y => y === x).length - st.b.filter(y => y === x).length)).fill(x);
  });
  const score = s => st.b.reduce((n, q) => n + (col(q) === s ? VAL[q.toLowerCase()] : 0), 0), lead = score(c) - score(other(c));
  const pill = active ? (game?.mode === 'bot' && c !== game.myColor ? p.pill : c === game?.myColor ? 'Your turn' : 'Thinking<span class="dots"></span>') : (game ? c === 'w' ? 'White' : 'Black' : '');
  return `${p.avatar}<div class="who"><b>${esc(p.name)}<span class="sub">${p.sub || ''}</span>${p.tag ? `<span class="tag">${p.tag}</span>` : ''}</b>
    <span class="caps">${taken.map(x => `<i class="pc ${pc(x)}"></i>`).join('')}${lead > 0 ? `<small>+${lead}</small>` : ''}</span></div>
    ${pill ? `<span class="pill">${pill}</span>` : ''}`;
}
const figurine = (s, c) => /^[KQRBN]/.test(s) ? `<i class="pc fig pc-${c}${s[0]}"></i>${s.slice(1)}` : s;

let lastControls = '', lastSans = 0, dropIn = false;
function render() {
  const st = cur(), check = inCheck(st), tg = targets().map(m => m.to), board = $('#board');
  board.innerHTML = '';
  $('#game').classList.toggle('flipped', flipped);
  for (let i = 0; i < 64; i++) {
    const sq = flipped ? 63 - i : i, p = st.b[sq], btn = document.createElement('button');
    btn.dataset.sq = sq;
    btn.className = (R(sq) + C(sq)) % 2 ? 'd' : 'l';
    if (st.last?.includes(sq) || sq === sel) btn.classList.add('hl');
    if (sq === sel) btn.classList.add('sel');
    if (marks.has(sq)) btn.classList.add('mark');
    if (check && sq === kingSq(st, st.turn)) btn.classList.add('check');
    if (tg.includes(sq)) btn.classList.add('target', ...(p !== '.' ? ['cap'] : []));
    if (canMove() && col(p) === st.turn) btn.classList.add('mine');
    if (p !== '.') btn.innerHTML = `<span class="pc ${pc(p)}"></span>`;
    btn.setAttribute('aria-label', sqName(sq) + (p !== '.' ? `, ${col(p) === 'w' ? 'white' : 'black'} ${NAME[p.toLowerCase()]}` : ''));
    if (i % 8 === 0) btn.insertAdjacentHTML('beforeend', `<span class="coord r" aria-hidden="true">${8 - R(sq)}</span>`);
    if (i >= 56) btn.insertAdjacentHTML('beforeend', `<span class="coord f" aria-hidden="true">${'abcdefgh'[C(sq)]}</span>`);
    board.append(btn);
  }
  if (anim) { // slide the piece that just moved (and the rook when castling), then a little squash on landing
    const slide = (from, to, land) => {
      const btn = board.querySelector(`[data-sq="${to}"]`), [fx, fy] = center(from), [tx, ty] = center(to);
      if (!btn?.firstChild) return;
      const start = anim.slide ? [{ transform: `translate(${(fx - tx) * 100}%, ${(fy - ty) * 100}%)` }] : [];
      btn.style.zIndex = 2;
      btn.firstChild.animate([...start, { transform: 'none', offset: anim.slide ? .65 : 0 },
        ...(land ? [{ transform: 'scale(1.14, .86)', offset: .82 }] : []), { transform: 'none' }],
        { duration: anim.slide ? 300 : 180, easing: 'ease-out' }).onfinish = () => btn.style.zIndex = '';
    };
    slide(anim.from, anim.to, true);
    if (anim.castle != null && anim.slide) slide(anim.castle, (anim.from + anim.to) / 2, false);
    anim = null;
  }
  if (dropIn) { // new game: pieces drop onto the board row by row
    board.querySelectorAll('.pc').forEach(p => { const r = R(+p.parentNode.dataset.sq); p.style.setProperty('--d', (r < 4 ? r : 7 - r) * 70 + 'ms'); p.classList.add('drop'); });
    dropIn = false;
  }
  if (fxQueue) { moveFx(...fxQueue); fxQueue = null; }
  $('#arrowG').innerHTML = [...arrows].map(a => arrow(+a.split('-')[0], +a.split('-')[1], '#ffaa00')).join('') + (hint ? `<g class="hint-arrow">${arrow(hint[0], hint[1], '#5fd35f')}</g>` : '');

  const [top, bottom] = flipped ? ['w', 'b'] : ['b', 'w'], live = game && !game.over && (game.mode === 'bot' || game.started);
  $('#topBar').innerHTML = barHTML(top, live && st.turn === top);
  $('#bottomBar').innerHTML = barHTML(bottom, live && st.turn === bottom);
  $('#topBar').classList.toggle('active', !!live && st.turn === top);
  $('#bottomBar').classList.toggle('active', !!live && st.turn === bottom);

  if (game) {
    const opp = player(other(game.myColor || 'w'));
    $('#gameTitle').textContent = game.mode === 'bot' ? `vs ${game.bot.name}` : `vs ${game.names[other(game.myColor || 'w')] || '…'}`;
    $('#status').textContent = game.over ? game.over.title : thinking ? `${opp.name} is thinking…` : canMove() ? (check ? 'Check! Your move' : 'Your move') : `Waiting for ${opp.name}…`;
  }
  // end-of-game card
  const o = game?.over;
  $('#over').hidden = !o || hideOver;
  if (o) {
    const won = o.win && o.win === game.myColor, lost = o.win && game.myColor && o.win !== game.myColor;
    $('#overTop').className = 'result-top ' + (won ? 'win' : lost ? 'lose' : '');
    const mine = player(game.myColor || 'w'), theirs = player(other(game.myColor || 'w'));
    $('#overTitle').textContent = won ? 'You Won!' : lost ? 'Nice Try!' : o.win ? o.title : "It's a Draw!";
    $('#overText').textContent = lost ? `${theirs.name} won ${o.text}` : o.text;
    $('#overMascot').innerHTML = won ? mine.avatar : lost ? theirs.avatar : mine.avatar + theirs.avatar;
    $('#overMedal').hidden = !game.newMedal;
    if (game.newMedal) $('#overMedal').innerHTML = `<span class="medal got" style="--bc:${game.bot.color}"></span>New medal: ${game.bot.name}!`;
    const asked = game.mode === 'online' && game.rematch?.[game.myColor], theyAsked = game.mode === 'online' && game.rematch?.[other(game.myColor)];
    $('#rematch').textContent = asked ? 'Waiting…' : theyAsked ? 'Accept Rematch' : 'Rematch';
  }
  // promotion picker
  $('#promo').hidden = !promoMove;
  $('#promoCard').innerHTML = promoMove ? [...'qrbn'].map(t => `<button data-promo="${t}" aria-label="${NAME[t]}"><i class="pc pc-${st.turn}${t.toUpperCase()}"></i></button>`).join('') : '';
  // draw offer / rematch banner (online)
  const offer = game?.mode === 'online' && !game.over && game.drawOffer && game.drawOffer !== game.myColor;
  const rem = game?.mode === 'online' && game.over && game.rematch?.[other(game.myColor)] && !game.rematch?.[game.myColor];
  $('#banner').hidden = !offer && !rem;
  if (offer) $('#banner').innerHTML = '<span>Your opponent offers a draw</span><button class="btn green" data-act="draw">Accept</button><button class="btn" data-act="decline">No</button>';
  if (rem) $('#banner').innerHTML = '<span>Your opponent wants a rematch!</span><button class="btn green" data-act="rematch">Play</button>';
  // move list
  const sans = (game || IDLE).sans;
  let rows = '';
  for (let i = 0; i < sans.length; i += 2) {
    const fresh = j => j === sans.length - 1 && sans.length > lastSans ? ' fresh' : ''; // only the move that was just played pops in
    const cell = j => `<td class="${j === sans.length - 1 ? 'now' : ''}${fresh(j)}">${sans[j] ? `<span>${figurine(sans[j], j % 2 ? 'b' : 'w')}</span>` : ''}</td>`;
    rows += `<tr><td>${i / 2 + 1}.</td>${cell(i)}${cell(i + 1)}</tr>`;
  }
  $('#moveRows').innerHTML = rows;
  lastSans = sans.length;
  $('#movesEmpty').hidden = sans.length > 0 || !!game?.over;
  $('#moves').scrollTop = 1e9;
  const c = controls();
  if (c !== lastControls) { $('#controls').innerHTML = lastControls = c; }
  $('#controls [data-act="undo"]')?.toggleAttribute('disabled', !game?.moves.length);
  $('#evalSwitch').hidden = game?.mode !== 'bot'; // no engine help against real people
  showEval();
}

// ---------- sounds (Lichess "sfx" set by Enigmahack, AGPLv3+) ----------
const SOUNDS = { move: 'Move', capture: 'Capture', check: 'Check', win: 'Victory', lose: 'Defeat', draw: 'Draw',
  start: 'GenericNotify', joined: 'NewChallenge', medal: 'Tournament1st' };
const clips = {};
function sound(kind) {
  if (!settings.sound || !SOUNDS[kind]) return;
  const a = clips[kind] ??= new Audio(`sounds/${SOUNDS[kind]}.mp3`);
  a.currentTime = 0;
  a.play().catch(() => {}); // browsers block sound until the first click; that's fine
}
function moveSound(st, m) {
  const n = play(st, m);
  sound(inCheck(n) ? 'check' : st.b[m.to] !== '.' || m.ep ? 'capture' : 'move');
}

// ---------- move effects: poof on capture, points, CHECK!, sparkles ----------
let fxQueue = null;
function fxAt(sq, cls, html = '', ms = 900) {
  const [x, y] = center(sq), el = document.createElement('div');
  el.className = 'fx ' + cls;
  el.style.left = x / 8 * 100 + '%'; el.style.top = y / 8 * 100 + '%';
  el.innerHTML = html;
  $('#fx').append(el);
  setTimeout(() => el.remove(), ms);
}
const burst = (n, color) => Array.from({ length: n }, (_, i) => `<i style="--a:${i * 360 / n}deg;--c:${color}"></i>`).join('');
function moveFx(st, m) {
  const victim = m.ep ? 'p' : st.b[m.to].toLowerCase(), n = play(st, m), mover = col(st.b[m.from]);
  if (victim !== '.') {
    fxAt(m.to, 'poof', burst(10, mover === 'w' ? '#ffffff' : '#5a5653'));
    if (game?.myColor === mover && VAL[victim]) fxAt(m.to, 'points', `+${VAL[victim]}`, 1100);
  }
  if (isPromo(st, m)) fxAt(m.to, 'poof sparkle', burst(12, '#ffd23f'), 1000);
  if (inCheck(n)) {
    const k = $(`#board [data-sq="${kingSq(n, n.turn)}"]`);
    k?.classList.add('shake');
    $('#fx').insertAdjacentHTML('beforeend', '<div class="fx-check">Check!</div>');
    setTimeout(() => $('.fx-check')?.remove(), 1100);
  }
}

// ---------- board colours ----------
const THEMES = { green: ['#ebecd0', '#739552'], ocean: ['#e3f1fb', '#5d9fd6'], candy: ['#ffe6f0', '#ee88b3'], sunny: ['#fff4c9', '#eeb33d'], grape: ['#efe6ff', '#9a79d6'] };
function setTheme(t) {
  if (!THEMES[t]) t = 'green';
  settings.theme = store('chessTheme', t);
  document.documentElement.style.setProperty('--light', THEMES[t][0]);
  document.documentElement.style.setProperty('--dark', THEMES[t][1]);
  $$('.themes').forEach(box => box.innerHTML = Object.entries(THEMES).map(([k, [a, b]]) =>
    `<button data-theme="${k}" class="${k === t ? 'on' : ''}" style="--a:${a};--b:${b}" aria-label="${k} board" title="${k[0].toUpperCase() + k.slice(1)}"></button>`).join(''));
}
document.addEventListener('click', e => { const t = e.target.closest('[data-theme]')?.dataset.theme; if (t) setTheme(t); });
setTheme(stored('chessTheme'));

// ---------- medals: beat a bot to earn its medal ----------
const medals = new Set((() => { try { return JSON.parse(stored('chessMedals') || '[]'); } catch { return []; } })());
function renderMedals() {
  $('#medalRow').innerHTML = BOTS.map(b => `<span class="medal ${medals.has(b.name) ? 'got' : ''}" style="--bc:${b.color}" title="${b.name}${medals.has(b.name) ? ' (won!)' : ''}"></span>`).join('');
  $('#medalCount').textContent = `${medals.size} / ${BOTS.length}`;
}
renderMedals();
function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cv = $('#confetti'), ctx = cv.getContext('2d'), W = cv.width = cv.offsetWidth, H = cv.height = cv.offsetHeight;
  const bits = Array.from({ length: 160 }, () => ({ x: Math.random() * W, y: -Math.random() * H * .6, vx: (Math.random() - .5) * 3, vy: 2 + Math.random() * 3,
    r: Math.random() * 6, vr: (Math.random() - .5) * .3, c: pick(['#81b64c', '#ffd84a', '#ef6b5b', '#5fb4f0', '#a77bf3', '#fff']) }));
  const t0 = performance.now();
  (function frame(t) {
    ctx.clearRect(0, 0, W, H);
    for (const b of bits) {
      b.x += b.vx; b.y += b.vy; b.vy += .04; b.r += b.vr;
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.r); ctx.fillStyle = b.c; ctx.fillRect(-5, -3, 10, 6); ctx.restore();
    }
    if (t - t0 < 3500) requestAnimationFrame(frame); else ctx.clearRect(0, 0, W, H);
  })(t0);
}

// ---------- start ----------
show('menu');
render();
const room = new URLSearchParams(location.search).get('room');
if (room) joinRoom(room);
