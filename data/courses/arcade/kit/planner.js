// Optional reference for the test pilot workshop. The planner knows only
// the four original charts. See PILOT.md for the movement restrictions.
import {pulses} from './flight.js';

const directions = [['W', 0, 0], ['L', -1, 0], ['R', 1, 0], ['U', 0, -1], ['D', 0, 1]];
const center = i => 48 * i + 24;
const gcd = (a, b) => b === 0 ? a : gcd(b, a % b);

// The first patrol traverses the full line and back in 160 ticks.
// A second one may have its own period. Both must repeat together.
export function period(chart) {
  let all = 1;
  for (const [, , low, high, speed] of chart.rails) {
    const distance = 96 * (high - low);
    const p = distance / gcd(distance, speed);
    all = all * p / gcd(all, p);
  }
  return all;
}

// Predict how many safe ticks a move buys for every possible launch
// phase. A starting point may be safe even if its destination is not.
function exposure(rules, patrols, x, y, dx, dy, input, cycle) {
  const safe = new Uint8Array(cycle).fill(input.length);
  let v = 0;
  for (let i = 0; i < input.length; ++i) {
    v = rules.thrust(v, input[i] ? 1 : 0, 6);
    x += dx * v;
    y += dy * v;
    for (const {fixed, ys} of patrols) {
      if (Math.abs(x - fixed) >= 32) continue;
      for (let phase = 0; phase < cycle; ++phase) {
        const droneY = ys[(phase + i + 1) % cycle];
        if (Math.abs(y - droneY) < 24 && i < safe[phase]) safe[phase] = i;
      }
    }
  }
  return safe;
}

export function model(chart, rules) {
  const cycle = period(chart);
  const patrols = chart.rails.map(([axis, fixed, low, high, speed, offset]) => {
    if (axis !== 'y') throw new Error('This project assumes vertical patrols.');
    const ys = Array.from({length: cycle}, (_, t) =>
      rules.patrol(center(low), center(high), speed, offset, t));
    return {fixed: center(fixed), ys};
  });
  const board = chart.rows.join('');
  const dock = board.indexOf('D');
  const embers = [...board].flatMap((c, i) => c === '*' ? [i] : []);
  if (embers.length > 3) throw new Error('Try the four original charts.');
  const full = (1 << embers.length) - 1;
  const edges = [[], []]; // empty and loaded
  for (const load of [0, 1]) {
    const blocked = load ? '#B' : '#A';
    for (let tile = 0; tile < 128; ++tile) {
      const list = [];
      edges[load][tile] = list;
      if (blocked.includes(board[tile])) continue;
      const x = tile % 16, y = Math.floor(tile / 16);
      for (const [letter, dx, dy] of directions) {
        for (let n = 1; ; ++n) {
          const col = x + dx * n, row = y + dy * n;
          const to = row * 16 + col;
          if (col < 0 || col >= 16 || row < 0 || row >= 8 || blocked.includes(board[to])) break;
          const input = pulses(letter, n);
          const safe = exposure(rules, patrols, center(x), center(y), dx, dy, input, cycle);
          list.push({to, word: letter + n, duration: input.length, safe, ember: embers.indexOf(to) + 1});
          if (letter === 'W' || board[to] === 'D' || board[to] === '*') break;
        }
      }
    }
  }
  return {cycle, dock, full, edges};
}

// A launch delay changes patrol positions. The delay itself does not
// count toward travel time. Every move thereafter costs a positive integer.
export function plan(graph, launch = 0, limit = 5000) {
  const {cycle, dock, full, edges} = graph;
  // Number a state by delivered mask, held ID (0 if empty), tile, phase.
  const id = (bank, held, tile, t) => ((bank * 4 + held) * 128 + tile) * cycle + (t + launch) % cycle;
  const count = (full + 1) * 4 * 128 * cycle;
  const best = new Int32Array(count).fill(limit + 1);
  const parent = new Int32Array(count);
  const action = new Uint8Array(count);
  const start = id(0, 0, dock, 0);
  const queue = Array.from({length: limit + 1}, () => []);

  function path(state) {
    const words = [];
    while (state !== start) {
      const prev = parent[state];
      const from = Math.floor(prev / cycle);
      const list = edges[+(Math.floor(from / 128) % 4 !== 0)][from % 128];
      words.push(list[action[state]].word);
      state = prev;
    }
    // Combine consecutive waits for a short, readable replay.
    const tape = [];
    for (const word of words.reverse()) {
      if (word === 'W1' && tape.at(-1)?.startsWith('W')) {
        tape.push('W' + (Number(tape.pop().slice(1)) + 1));
      } else tape.push(word);
    }
    return tape.join(' ');
  }

  queue[0].push(start);
  best[start] = 0;
  let settled = 0;
  for (let t = 0; t <= limit; ++t) {
    for (const state of queue[t]) {
      if (best[state] !== t) continue;
      settled++;
      const phase = state % cycle;
      const packed = Math.floor(state / cycle);
      const tile = packed % 128;
      const held = Math.floor(packed / 128) % 4;
      const bank = Math.floor(packed / 512);
      if (bank === full) return {time: t, tape: path(state), settled};
      const moves = edges[+!!held][tile];
      for (let k = 0; k < moves.length; ++k) {
        const move = moves[k];
        let cargo = held, delivered = bank;
        if (move.to === dock && held) {
          delivered |= 1 << (held - 1);
          cargo = 0;
        } else if (move.ember && !held && !(bank & (1 << (move.ember - 1)))) {
          cargo = move.ember;
        }
        // The last drop finishes before the seven settling ticks.
        const cost = move.duration - (delivered === full ? 7 : 0);
        if (cost > move.safe[phase] || t + cost > limit) continue;
        const next = id(delivered, cargo, move.to, t + cost);
        if (t + cost < best[next]) {
          best[next] = t + cost;
          parent[next] = state;
          action[next] = k;
          queue[t + cost].push(next);
        }
      }
    }
    queue[t] = null;
  }
  return null;
}
