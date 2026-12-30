// A level is twelve pairs of adjacent openings. A real cartridge and a small,
// independent route planner let the player test both sides of the design.
const moves = [['.', 0], ['L', -1], ['R', 1]];

export function riverSource(original, gaps, spacing) {
  if (gaps.length !== 12 || !gaps.every(x => Number.isInteger(x) && x >= 0 && x < 16)) {
    throw new Error('Use twelve opening columns between 0 and 15.');
  }
  if (!Number.isInteger(spacing) || spacing < 1 || spacing > 5) {
    throw new Error('Leave one to five frames between gates.');
  }
  const byAddress = new Map(gaps.map((col, i) => [i + 16, col]));
  byAddress.set(2, spacing - 1);
  return original.replace(/^LDI \d+\nSTA (\d+)$/gm, (line, address) =>
    byAddress.has(+address) ? `LDI ${byAddress.get(+address)}\nSTA ${address}` : line);
}

export function riverPlan(gaps, spacing) {
  // Keep the cheapest prefix per column. On a tie, compare the button tapes.
  let routes = new Map([[7, { cost: 0, tape: '' }]]);
  const finish = 8 + (gaps.length - 1) * spacing;
  for (let tick = 1; tick <= finish; tick++) {
    const gate = (tick - 8) / spacing;
    const gap = gaps[gate];
    const next = new Map();
    for (const [col, prefix] of routes) {
      for (const [key, delta] of moves) {
        const dest = (col + delta + 16) % 16;
        if (gap !== undefined && dest !== gap && dest !== (gap + 1) % 16) continue;
        const cost = prefix.cost + Math.abs(delta);
        const tape = prefix.tape + key;
        const old = next.get(dest);
        if (!old || cost < old.cost || (cost === old.cost && tape < old.tape)) {
          next.set(dest, { cost, tape });
        }
      }
    }
    if (!next.size) return { blocked: gate + 1, tick };
    routes = next;
  }
  return [...routes.values()].sort((a, b) =>
    a.cost - b.cost || (a.tape < b.tape ? -1 : a.tape > b.tape ? 1 : 0))[0];
}

export function mountRiver(root, original, assemble, load) {
  const initial = [...original.matchAll(/^LDI (\d+)\nSTA (1[6-9]|2[0-7])$/gm)]
    .map(m => Number(m[1]));
  root.innerHTML = `<summary>Game workshop · Night Passage</summary>
    <p>Move the boat through 12 gates. Your column starts at 7 and wraps from 15 to 0. Movement happens before the collision check. The first gate reaches you on frame 8.</p>
    <p>Change a gate by editing the first open column. Its neighbor to the right is also open. Try bringing the gates closer together. Is there still a safe route?</p>
    <label>Opening columns, in travel order
      <input data-gaps value="${initial.join(' ')}" maxlength="96" spellcheck="false">
    </label>
    <label>Frames between gates
      <select data-spacing><option>1</option><option>2</option><option selected>3</option><option>4</option><option>5</option></select>
    </label>
    <div class="actions">
      <button class="btn" data-river-load>Load river</button>
      <button data-can>Check if playable</button>
      <button data-river-reset>Original layout</button>
    </div>
    <p class="small">Loading creates a My river preset and resets the console. Save any edits to that preset before replacing it. Use Frame or Play to steer it yourself.</p>
    <p data-river-message role="status"></p>
    <label>Recording · one character per frame
      <input data-tape maxlength="128" spellcheck="false" autocapitalize="characters" value=".......R">
    </label>
    <p class="small">Use a dot to stay still, L for left and R for right. The example moves on frame eight. Watch a recording on the console, or export it as a test for your own emulator.</p>
    <div class="actions">
      <button data-run-tape>Play recording</button>
      <button data-plan>Reveal a route</button>
      <button data-sample>Show lesson 30 input</button>
    </div>
    <p data-river-status role="status"></p>
    <pre tabindex="0" hidden data-recording></pre>
    <p>Open <code>PASSAGE.md</code> in the project kit to program this game and verify each stage.</p>`;
  const get = selector => root.querySelector(selector);
  const field = get('[data-gaps]');
  const interval = get('[data-spacing]');
  const tape = get('[data-tape]');
  const message = get('[data-river-message]');
  const status = get('[data-river-status]');
  const output = get('[data-recording]');

  function clear() {
    message.textContent = status.textContent = '';
    output.hidden = true;
  }
  field.oninput = interval.onchange = tape.oninput = clear;
  get('[data-river-reset]').onclick = () => {
    field.value = initial.join(' ');
    interval.value = '3';
    tape.value = '.......R';
    clear();
    message.textContent = 'Original settings restored. Load the river to play them.';
  };
  function action(selector, fn, target = message) {
    get(selector).onclick = () => {
      clear();
      try {
        const values = field.value.trim().split(/\s+/);
        const gaps = values.map(s => /^\d+$/.test(s) ? Number(s) : NaN);
        const spacing = Number(interval.value);
        fn(gaps, spacing, riverSource(original, gaps, spacing));
      } catch (error) {
        target.textContent = error.message;
      }
    };
  }
  function plan(gaps, spacing, show) {
    const route = riverPlan(gaps, spacing);
    const target = show ? status : message;
    if (route.blocked) {
      target.textContent = `No safe path past gate ${route.blocked} on frame ${route.tick}. Give the boat more time or move that opening.`;
    } else if (show) {
      tape.value = route.tape;
      status.textContent = `Recording filled with a safe route. It uses ${route.cost} movement frames out of ${route.tape.length}.`;
    } else {
      message.textContent = `Playable. A safe journey takes ${route.tape.length} frames.`;
    }
  }
  function recording() {
    const text = tape.value.trim().toUpperCase();
    if (!/^[.LR]{1,128}$/.test(text)) throw new Error('Use 1 to 128 characters from . L R without spaces.');
    return [...text].map(k => '.LR'.indexOf(k));
  }
  action('[data-river-load]', (_, __, source) => load(source, []));
  action('[data-can]', (gaps, spacing) => plan(gaps, spacing, false));
  action('[data-plan]', (gaps, spacing) => plan(gaps, spacing, true), status);
  action('[data-run-tape]', (_, __, source) => load(source, recording()), status);
  action('[data-sample]', (_, __, source) => {
    const masks = recording();
    output.textContent = `${masks.length} 128\n${assemble(source)}\n${masks.join(' ')}`;
    output.hidden = false;
    status.textContent = 'Copy all three lines into your program. This is a local practice case.';
  }, status);
}
