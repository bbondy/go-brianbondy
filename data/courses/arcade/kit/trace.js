// Verify your own flight inside the real game simulator.
import * as engine from './cabinet.js';
import {rules} from './rules.js';
import {traceTape} from './flight.js';

const [index, ...commands] = process.argv.slice(2);
const chart = engine.charts[Number(index) - 1];
if (!chart || !commands.length) {
  console.error('Usage: node trace.js 1 R11 L11');
  process.exit(2);
}

try {
  const {events, records, success} = traceTape(engine, rules, chart, commands.join(' '));
  console.log(chart.name);
  for (const {tick, action} of events) console.log('Tick', tick, action);
  const g = records.at(-1).state;
  console.log(success ? 'Complete' : 'Incomplete', g.ticks, 'ticks,', g.score, 'points');
  if (!success) process.exitCode = 1;
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}
