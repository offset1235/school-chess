// School Chess server: serves the site in ./public and runs online games between computers.
// No dependencies. Start with:  node server.js   (then open http://localhost:3000)
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto'), os = require('os');
const chess = require('./public/chess.js');

const PORT = process.env.PORT || 3000, ROOT = path.join(__dirname, 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.wasm': 'application/wasm', '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.mp3': 'audio/mpeg','.json': 'application/json' };
const rooms = new Map();   // code -> room
let waiting = null;        // code of the room waiting for a quick-match opponent

const cleanName = n => String(n ?? '').replace(/[^\p{L}\p{N} _-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16) || 'Player';
const colorOf = (room, player) => room.ids.w === player ? 'w' : room.ids.b === player ? 'b' : null;
const winTitle = c => (c === 'w' ? 'White' : 'Black') + ' Won';

function makeRoom(player, name) {
  let code;
  do code = Array.from(crypto.randomBytes(5), b => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[b % 31]).join(''); while (rooms.has(code));
  const color = crypto.randomInt(2) ? 'w' : 'b';
  const room = { code, ids: { [color]: player }, names: { [color]: name }, moves: [], over: null, drawOffer: null, rematch: {}, game: 1, clients: new Set(), touched: Date.now() };
  rooms.set(code, room);
  return { room, color };
}

function join(room, player, name) {
  let c = colorOf(room, player);
  if (!c && (c = !room.ids.w ? 'w' : !room.ids.b ? 'b' : null)) { room.ids[c] = player; room.names[c] = name; }
  return c; // null = watching only
}

function broadcast(room) {
  room.touched = Date.now();
  const online = { w: false, b: false };
  for (const cl of room.clients) { const c = colorOf(room, cl.player); if (c) online[c] = true; }
  for (const cl of room.clients) {
    const snap = { code: room.code, you: colorOf(room, cl.player), moves: room.moves, names: room.names, joined: { w: !!room.ids.w, b: !!room.ids.b },
      online, over: room.over, drawOffer: room.drawOffer, rematch: room.rematch, game: room.game };
    cl.res.write(`data: ${JSON.stringify(snap)}\n\n`);
  }
}
const isOnline = (room, c) => [...room.clients].some(cl => colorOf(room, cl.player) === c);

function events(req, res, room, player) {
  if (!room) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
  const cl = { res, player };
  room.clients.add(cl);
  broadcast(room);
  const ping = setInterval(() => res.write(': ping\n\n'), 25000);
  req.on('close', () => { clearInterval(ping); room.clients.delete(cl); if (rooms.has(room.code)) broadcast(room); });
}

async function readBody(req) {
  let s = '';
  for await (const chunk of req) { s += chunk; if (s.length > 10000) throw new Error('Request too big'); }
  return s ? JSON.parse(s) : {};
}
const send = (res, status, obj) => { res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(obj)); };

async function api(req, res, url) {
  const [, , action, rawCode = ''] = url.pathname.split('/'); // /api/<action>/<code>
  const code = rawCode.toUpperCase();
  if (req.method === 'GET' && action === 'events') return events(req, res, rooms.get(code), url.searchParams.get('player'));
  if (req.method !== 'POST') return send(res, 405, { error: 'Use POST' });
  const body = await readBody(req), player = String(body.player ?? ''), name = cleanName(body.name);
  if (!/^[a-f0-9]{16,64}$/.test(player)) return send(res, 400, { error: 'Bad player id' });

  if (action === 'create') { const { room, color } = makeRoom(player, name); return send(res, 200, { code: room.code, color }); }
  if (action === 'quick') {
    const w = waiting && rooms.get(waiting);
    if (w && colorOf(w, player)) return send(res, 200, { code: w.code });
    if (w && !(w.ids.w && w.ids.b) && isOnline(w, w.ids.w ? 'w' : 'b')) {
      join(w, player, name); waiting = null; broadcast(w);
      return send(res, 200, { code: w.code });
    }
    const { room } = makeRoom(player, name);
    waiting = room.code;
    return send(res, 200, { code: room.code });
  }

  const room = rooms.get(code);
  if (!room) return send(res, 404, { error: 'Game not found. Check the code and try again.' });
  if (action === 'join') { const color = join(room, player, name); broadcast(room); return send(res, 200, { code, color }); }
  const me = colorOf(room, player);
  if (!me) return send(res, 403, { error: 'You are not playing in this game' });

  if (action === 'cancel') {
    if (waiting === code) waiting = null;
    if (!(room.ids.w && room.ids.b)) { for (const cl of room.clients) cl.res.end(); rooms.delete(code); }
    return send(res, 200, { ok: true });
  }
  if (action === 'move') {
    if (room.over) return send(res, 409, { error: 'The game is over' });
    if (!(room.ids.w && room.ids.b)) return send(res, 409, { error: 'Waiting for your opponent' });
    if (body.ply !== room.moves.length) return send(res, 409, { error: 'Out of sync, reloading the game' });
    const { states } = chess.replay(room.moves), st = states[states.length - 1];
    if (st.turn !== me) return send(res, 409, { error: "It's not your turn" });
    const m = chess.fromUci(st, body.uci);
    if (!m) return send(res, 400, { error: 'Illegal move' });
    room.moves.push(chess.uci(st, m));
    room.drawOffer = null;
    room.over = chess.result([...states, chess.play(st, m)]);
  } else if (action === 'resign') {
    if (!room.over) room.over = { title: winTitle(chess.other(me)), text: 'by resignation', win: chess.other(me) };
  } else if (action === 'draw') {
    if (!room.over && room.moves.length) {
      if (room.drawOffer && room.drawOffer !== me) room.over = { title: 'Draw', text: 'by agreement' };
      else room.drawOffer = me;
    }
  } else if (action === 'decline') {
    if (room.drawOffer && room.drawOffer !== me) room.drawOffer = null;
  } else if (action === 'rematch') {
    if (!room.over) return send(res, 409, { error: 'The game is still going' });
    room.rematch[me] = true;
    if (room.rematch.w && room.rematch.b) // new game, colors swapped
      Object.assign(room, { ids: { w: room.ids.b, b: room.ids.w }, names: { w: room.names.b, b: room.names.w }, moves: [], over: null, drawOffer: null, rematch: {}, game: room.game + 1 });
  } else return send(res, 404, { error: 'Unknown action' });

  broadcast(room);
  send(res, 200, { ok: true });
}

function serveFile(res, pathname) {
  const file = path.join(ROOT, path.normalize(decodeURIComponent(pathname === '/' ? '/index.html' : pathname)));
  if (!file.startsWith(ROOT + path.sep)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  });
}

http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url.replace(/^\/+/, '/'), 'http://localhost'); // "//x" would parse as a host and throw

    if (url.pathname.startsWith('/api/')) await api(req, res, url);
    else serveFile(res, url.pathname);
  } catch (e) {
    if (!res.headersSent) send(res, 400, { error: e.message });
  }
}).listen(PORT, () => {
  console.log(`School Chess is running: http://localhost:${PORT}`);
  for (const nets of Object.values(os.networkInterfaces()))
    for (const n of nets) if (n.family === 'IPv4' && !n.internal) console.log(`Other computers on this network: http://${n.address}:${PORT}`);
});

// Forget games nobody has looked at for 3 hours.
setInterval(() => {
  for (const [code, room] of rooms) if (!room.clients.size && Date.now() - room.touched > 3 * 3600e3) rooms.delete(code);
}, 600e3).unref();
