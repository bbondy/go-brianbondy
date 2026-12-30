// A tape is a space-separated list of straight flights and waits.
// R3 flies right three tiles from rest. W3 waits for three ticks.
const bit = {L: 1, R: 2, U: 4, D: 8};

export function pulses(direction, n) {
  if (direction === 'W') return Array(n).fill(0);
  const key = bit[direction];
  return [...Array(8 * n + 1).fill(key), 0, 0, 0, key, key, 0];
}

export function parseTape(text) {
  if (text.length > 2048) throw new Error('Limit the tape to 2,048 characters.');
  const words = text.toUpperCase().trim().split(/\s+/);
  if (!words[0]) throw new Error('Enter a flight, for example R11 L11.');
  if (words.length > 200) throw new Error('Use at most 200 commands.');
  let ticks = 0;
  return words.map((word, i) => {
    const m = /^([LRUDW])([1-9]\d{0,3})$/.exec(word);
    const error = 'Command ' + (i + 1) + ' needs a direction (L, R, U, D) and 1–15 tiles, or W and 1–999 ticks.';
    if (!m || +m[2] > (m[1] === 'W' ? 999 : 15)) throw new Error(error);
    const input = pulses(m[1], +m[2]);
    ticks += input.length;
    if (ticks > 5000) throw new Error('This tape runs longer than 5,000 ticks. Try a shorter route.');
    return {word, input};
  });
}

// Test every single tick against the actual game. The simulator can stop
// partway through the last move, as soon as it banks the final ember.
export function traceTape(engine, rules, chart, text, launch = 0) {
  const commands = parseTape(text);
  const ship = engine.startChart(rules, chart);
  ship.ticks = launch;
  const records = [];
  const events = [];
  const save = (command, key) => {
    // tick() mutates the trail in place. The other objects are immutable.
    records.push({state: {...ship, trail: ship.trail.slice()}, command, key});
  };
  save('Start', 0);
  let success = false;
  outer: for (const {word, input} of commands) {
    const x = ship.x, y = ship.y;
    const n = Number(word.slice(1));
    const dx = word[0] === 'R' ? n : word[0] === 'L' ? -n : 0;
    const dy = word[0] === 'D' ? n : word[0] === 'U' ? -n : 0;
    for (const key of input) {
      engine.tick(ship, rules, key);
      save(word, key);
      if (ship.event !== 'none') {
        const action = ship.event === 'take' ? 'Picked up ember ' + ship.held :
          ship.event === 'drop' ? 'Delivered cargo' : 'Hit a drone';
        events.push({tick: records.length - 1, action});
      }
      if (ship.mode === 'won') {
        success = true;
        break outer;
      }
      if (ship.event === 'hit' || ship.mode === 'lost') break outer;
    }
    if (ship.x !== x + 48 * dx || ship.y !== y + 48 * dy || ship.vx || ship.vy) {
      events.push({tick: records.length - 1, action: 'Blocked on ' + word + '. Check the wall or gate.'});
      break;
    }
  }
  return {records, events, success};
}
