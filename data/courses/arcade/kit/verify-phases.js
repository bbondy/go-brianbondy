// Optional slower check. Prove that every planned trip replays correctly
// under the game's own movement, patrol and contact rules.
import assert from 'node:assert/strict';
import * as engine from './cabinet.js';
import {model, plan} from './planner.js';
import {rules} from './rules.js';
import {traceTape} from './flight.js';

const expected = [
  [1, 183, 183],
  [160, 513, 527],
  [120, 635, 652],
  [480, 1032, 1065],
];
for (const [index, chart] of engine.charts.entries()) {
  const graph = model(chart, rules);
  const durations = [];
  for (let launch = 0; launch < graph.cycle; ++launch) {
    const route = plan(graph, launch, 1500);
    assert(route, 'No route for ' + chart.name + ' at phase ' + launch);
    const {records, events, success} = traceTape(engine, rules, chart, route.tape, launch);
    assert(success, JSON.stringify([chart.name, launch, route.tape, events]));
    assert.equal(records.length - 1, route.time);
    assert.equal(records.at(-1).state.hulls, 3);
    durations.push(route.time);
  }
  const low = Math.min(...durations), high = Math.max(...durations);
  assert.deepEqual([graph.cycle, low, high], expected[index]);
  console.log(chart.name, graph.cycle, 'phases, best', low, 'worst', high);
}
