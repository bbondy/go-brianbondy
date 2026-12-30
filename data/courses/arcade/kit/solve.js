import {model, plan} from './planner.js';
import {rules} from './rules.js';
import * as engine from './cabinet.js';
import {traceTape} from './flight.js';

for (const chart of engine.charts) {
  const graph = model(chart, rules);
  const result = plan(graph);
  if (!result) throw new Error('No route for ' + chart.name);
  const {success, records} = traceTape(engine, rules, chart, result.tape);
  if (!success || records.length - 1 !== result.time) throw new Error('Replay differs from prediction');
  console.log(chart.name, graph.cycle, 'phases,', result.settled, 'positions settled');
  console.log(result.time, 'ticks:', result.tape);
}
