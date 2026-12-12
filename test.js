// Rules self-check: node test.js
const assert = require('assert');
const c = require('./public/chess.js');

const perft = (st, d) => d ? c.legal(st).reduce((n, m) => n + perft(c.play(st, m), d - 1), 0) : 1;
assert.strictEqual(perft(c.newState(), 3), 8902, 'perft(3)');

const game = moves => c.replay(moves.split(' '));
const mate = game('f2f3 e7e5 g2g4 d8h4');
assert.deepStrictEqual(mate.sans.at(-1), 'Qh4#');
assert.strictEqual(c.result(mate.states).text, 'by checkmate');

assert.strictEqual(game('e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 e1g1').sans.at(-1), 'O-O');
assert.strictEqual(game('e2e4 a7a6 e4e5 d7d5 e5d6').sans.at(-1), 'exd6');
assert.strictEqual(game('e2e5'), null, 'illegal move is rejected');
assert.strictEqual(c.result(game('g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1 f6g8').states).text, 'by repetition');

const promo = { ...c.newState(), b: [...'....k...P' + '.'.repeat(51) + 'K...'], cr: '' };
assert.strictEqual(c.san(promo, c.fromUci(promo, 'a7a8n')), 'a8=N');
assert.strictEqual(c.toFen(c.newState()), 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
console.log('all chess checks passed');
