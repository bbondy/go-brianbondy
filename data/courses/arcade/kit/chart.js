// Check a workshop file and replay a tape locally with your installed rules.
// Examples in LEVELS.md. Run from the extracted kit folder with Node 18+.
import { readFileSync, statSync } from 'node:fs';
import * as engine from './cabinet.js';
import { rules } from './rules.js';
import { traceTape } from './flight.js';
import { readChart, fileLimit, chartStatus, canFly, findOpening, routeTape } from './workshop.js';

function check(path, words) {
  if (!path) throw new Error('Usage: node chart.js examples/sluice.txt [flight commands]');
  const file = statSync(path);
  if (!file.isFile() || file.size > fileLimit) throw new Error('Choose a text file up to 512 bytes.');
  const rows = readChart(readFileSync(path, 'utf8'));
  const analyse = candidate => engine.planChart(rules, candidate);
  const plan = analyse(rows);
  console.log(chartStatus(plan));
  if (!canFly(plan)) {
    if (plan.blocked?.length) {
      const hint = findOpening(rows, plan, analyse);
      if (hint) console.log('Try', hint.mark, 'at column', hint.x, 'row', hint.y, 'for ember', hint.id);
    }
    return 1;
  }
  for (const { id, a, b } of plan.routes) console.log('Ember', id, '·', a, 'out,', b, 'back');
  const tape = words.length ? words.join(' ') : routeTape(plan);
  const flight = traceTape(engine, rules, { rows, rails: [] }, tape);
  console.log('Flight tape', tape);
  for (const event of flight.events) console.log('Tick', event.tick, event.action);
  const state = flight.records.at(-1).state;
  console.log(flight.success ? 'Complete' : 'Incomplete', state.ticks, 'ticks,', state.score, 'points');
  return flight.success ? 0 : 1;
}

try {
  process.exitCode = check(process.argv[2], process.argv.slice(3));
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}
