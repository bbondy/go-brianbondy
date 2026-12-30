// An integration test for your finished kit. Run with node test-flight.js.
// These are inputs a pilot can produce, run through the very same world
// update as the canvas game. An unfinished rule should make a test fail.
import assert from 'node:assert/strict';
import { rules } from './rules.js';
import { charts, planChart, startChart, tick } from './cabinet.js';

const tapes = [
  'R11 L11',
  'D2 R12 L12 U2 U3 R12 L12 D3',
  'U3 W17 R12 D1 D4 L12 U2 U3 R12 D4 D1 W13 L12 U2',
  'U2 R7 L2 D5 L5 U3 U2 R6 D4 W13 R6 D1 U4 L7 D4 L5 U3 U2 R6 D4 R7 U3 L8 D4 L5 U3',
];

function* replay(tape) {
  for (const segment of tape.split(' ')) {
    const units = Number(segment.slice(1));
    if (segment[0] === 'W') {
      for (let i = 0; i < units; i++) yield 0;
      continue;
    }
    // A precisely timed tap after braking corrects the last 3 quarter pixels.
    // Each segment starts and ends at rest, one or more tiles apart.
    const bit = { L: 1, R: 2, U: 4, D: 8 }[segment[0]];
    for (let i = 0; i < units * 8 + 1; i++) yield bit;
    yield* [0, 0, 0, bit, bit, 0];
  }
}

let score = 0;
for (const [i, chart] of charts.entries()) {
  const flight = startChart(rules, chart, i + 1, charts.length, 3, score);
  for (const bit of replay(tapes[i])) {
    tick(flight, rules, bit);
    if (flight.mode !== 'fly') break;
  }
  assert.equal(flight.mode, i === 3 ? 'won' : 'clear', chart.name + ' did not finish');
  assert.equal(flight.hulls, 3, 'Unexpected drone contact');
  assert.equal(flight.score, [210, 540, 855, 1285][i], 'Check your delivery timing');
  score = flight.score;
  console.log(chart.name, flight.ticks, 'ticks,', score, 'points');
}

// Fly into the same patrol until out of hulls.
const crash = startChart(rules, charts[1]);
for (let t = 1; t <= 247; t++) {
  tick(crash, rules, 2);
  if (t === 75) {
    assert.equal(crash.shield, 75);
    assert.deepEqual([crash.x, crash.y], crash.dock);
  }
}
assert.equal(crash.hulls, 0);
assert.equal(crash.mode, 'lost');
console.log('Crash recovery and final loss passed.');

// A gate that closes while loaded can strand every pilot on the wrong side.
for (const [i, chart] of charts.entries()) {
  const plan = planChart(rules, chart.rows);
  assert.deepEqual(plan.blocked, []);
  assert.equal(plan.total, [22, 58, 68, 108][i]);
  for (const trip of plan.routes) {
    assert.deepEqual(trip.out[0], trip.back.at(-1));
    assert.deepEqual(trip.out.at(-1), trip.back[0]);
  }
}
const oneWay = rules.paint(charts[2].rows, 7, 6, '#');
assert.deepEqual(planChart(rules, oneWay).blocked, [[1, 'back'], [2, 'back']]);
assert.equal(planChart(rules, charts[2].rows).total, 68, 'Check the original chart after painting');
console.log('Workshop routes and one-way diagnostics passed.');
