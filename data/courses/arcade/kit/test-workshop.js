// Run with node test-workshop.js after installing all thirty rules.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as engine from './cabinet.js';
import { rules } from './rules.js';
import { traceTape } from './flight.js';
import { canFly, chartStatus, findOpening, pointAt, puzzle, readChart, routeTape, stroke } from './workshop.js';

const example = name => readChart(readFileSync(new URL('./examples/' + name + '.txt', import.meta.url), 'utf8'));
const plan = rows => engine.planChart(rules, rows);
const flight = (rows, tape = routeTape(plan(rows))) =>
  traceTape(engine, rules, { rows, rails: [] }, tape);
const board = (top, rest = []) => [top, ...rest].concat(Array(7 - rest.length).fill(''))
  .map(row => row.padEnd(16, '.'));

function expectFinish(rows, ticks, score) {
  const chart = plan(rows);
  assert.ok(canFly(chart), chartStatus(chart));
  const replay = flight(rows);
  assert.ok(replay.success, 'The route must play to completion');
  const last = replay.records.at(-1).state;
  assert.equal(last.hulls, 3);
  assert.equal(last.bank, 2 ** chart.embers.length - 1);
  if (ticks !== undefined) assert.equal(last.ticks, ticks);
  if (score !== undefined) assert.equal(last.score, score);
}

// 1. Exchange eight rows with a text editor. Accept Windows line endings,
// but never trim a significant space or lose an extra empty row.
const bridge = example('sluice');
const text = bridge.join('\n');
for (const contents of [text, text + '\n', '\uFEFF' + text.replaceAll('\n', '\r\n') + '\r\n']) {
  assert.deepEqual(readChart(contents), bridge);
}
assert.throws(() => readChart(text + '\n\n'), /8 rows/);
assert.throws(() => readChart(text.slice(1)), /Row 0/);
assert.throws(() => readChart(text.replace('D', ' ')), /Unknown tile at \(3, 3\)/);
assert.throws(() => readChart(text.replace('A', 'a')), /Unknown tile at \(8, 3\)/);
const rect = { left: 10, top: 12, width: 240, height: 120 };
assert.deepEqual(pointAt(rect, { clientX: 10, clientY: 12 }), [0, 0]);
assert.deepEqual(pointAt(rect, { clientX: 249.9, clientY: 131.9 }), [15, 7]);
assert.equal(pointAt(rect, { clientX: 250, clientY: 12 }), null);
assert.equal(pointAt(rect, { clientX: 10, clientY: 132 }), null);
assert.equal(pointAt(rect, { clientX: 9.9, clientY: 12 }), null);
assert.equal(pointAt({ ...rect, width: 0 }, { clientX: 10, clientY: 12 }), null);
assert.deepEqual(stroke([5, 2], [2, 2]), [[4, 2], [3, 2], [2, 2]]);
assert.deepEqual(stroke([0, 0], [3, 3]), [[1, 1], [2, 2], [3, 3]]);
console.log('Passed 1 · File format and board coordinates');

// 2. Separate brush restrictions, structural checks and actual route checks.
assert.match(plan(board('*')).error, /0 docks/);
assert.match(plan(board('D.D*')).error, /2 docks/);
assert.match(plan(board('D')).error, /1 to 16/);
assert.match(plan(board('D***************', ['**'])).error, /17 embers/);
const tooClose = plan(board('D....*', ['....B']));
assert.deepEqual(tooClose.cell, [4, 1]);
assert.match(tooClose.error, /\(5, 0\)/);
assert.equal(plan(board('D.A..*')).error, undefined);
assert.deepEqual(plan(board('D*')).blocked, []);
console.log('Passed 2 · Map structure and diagonal clearance');

// 3. Check both directions. A suggestion must improve the map without
// modifying it. A double-thick wall rules out a single-cell rescue.
assert.deepEqual(example('puzzle'), puzzle);
const original = puzzle.slice();
for (const [tile, why, mark] of [['B', 'back', 'A'], ['A', 'out', 'B'], ['#', 'both', '.']]) {
  const rows = rules.paint(puzzle, 8, 1, tile);
  const broken = plan(rows);
  assert.deepEqual(broken.blocked, [[1, why]]);
  assert.equal(canFly(broken), false);
  assert.throws(() => routeTape(broken), /Ember/);
  const opening = findOpening(rows, broken, plan);
  assert.equal(opening.mark, mark);
  const fixed = rules.paint(rows, opening.x, opening.y, opening.mark);
  if (tile === 'B') assert.deepEqual(fixed, bridge);
  expectFinish(fixed);
}
assert.deepEqual(puzzle, original);
assert.equal(plan(puzzle).fields.out[3][12], 13);
assert.equal(plan(puzzle).fields.back[3][12], -1);
assert.equal(plan(bridge).fields.back[3][12], 9);
const sealed = puzzle.map(row => row.slice(0, 7) + '##' + row.slice(9));
assert.equal(findOpening(sealed, plan(sealed), plan), null);
console.log('Passed 3 · One-way gates, repairs and sealed chambers');

// 4. A tile count hides turns. Check the actual flight, scoring and
// early pickup tick as well as the geometry.
assert.equal(routeTape(plan(bridge)), 'U2 R9 D2 L9');
const crossing = flight(bridge);
assert.equal(crossing.events[0].tick, 118);
for (const [tick, y, held] of [[117, 147, 0], [118, 153, 1], [125, 168, 1]]) {
  const { state } = crossing.records[tick];
  assert.deepEqual([state.x, state.y, state.held], [600, y, held]);
}
expectFinish(bridge, 197, 210);
assert.equal(flight(bridge, 'R9 L9').success, false);
const split = flight(bridge, 'U2 R4 R5 D2 L9');
assert.ok(split.success);
assert.equal(split.records.length - 1, 204);
assert.equal(split.records.at(-1).state.score, 205);
const shortcut = rules.paint(puzzle, 8, 4, 'A');
assert.equal(plan(shortcut).total, 24);
expectFinish(shortcut, 241, 205);
for (const [tape, ticks] of [['U2 R9 D2 D1 L9 U1', 227], ['U2 R9 D3 L9 U1', 220]]) {
  const trip = flight(shortcut, tape);
  assert.ok(trip.success);
  assert.equal(trip.records.length - 1, ticks);
}
const twins = example('twins');
assert.deepEqual(plan(twins).routes.map(r => r.id), [2, 1]);
expectFinish(twins, 181, 360);
for (const chart of engine.charts) expectFinish(chart.rows);
console.log('Passed 4 · The pilot and the game agree');

// 5. A map may be valid but exceed the optional replay budget. Manual
// flight should still be available to the pilot.
const crowded = board('D***************', ['*']);
expectFinish(crowded);
const long = [
  'D...............',
  '###############.',
  '................',
  '.###############',
  '................',
  '###############.',
  '****************',
  '################',
];
assert.equal(canFly(plan(long)), true);
assert.throws(() => routeTape(plan(long)), /200 commands|5,000 ticks/);
console.log('Passed 5 · Sixteen lights and the replay limit');
