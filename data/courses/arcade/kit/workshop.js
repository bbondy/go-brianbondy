// Chart workshop. The map is always eight lines of plain text.
// Flight rules and the cabinet own the simulation. This module edits a draft.
import { parseTape } from './flight.js';

const WIDTH = 16, HEIGHT = 8;
const names = { '.': 'Sky', '#': 'Stone', D: 'Dock', '*': 'Ember', A: 'Amber', B: 'Blue' };
const marks = Object.keys(names);
export const fileLimit = 512;
const blank = Array(HEIGHT).fill('.'.repeat(WIDTH));
blank[3] = '.D..............';
export const puzzle = [
  '........#.......',
  '........B.......',
  '........#.......',
  '...D....#...*...',
  '........#.......',
  '........#.......',
  '........#.......',
  '........#.......',
];

const point = ([x, y]) => '(' + x + ', ' + y + ')';
const positions = (rows, mark) => rows.flatMap((line, y) =>
  [...line].flatMap((c, x) => c === mark ? [[x, y]] : []));

export function chartRows(text) {
  return text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').replace(/\n$/, '').split('\n');
}

// Files can contain unsolved charts. A malformed file must leave the editor intact.
export function formatIssue(rows) {
  if (rows.length !== HEIGHT) {
    return { error: 'Expected 8 rows. Found ' + rows.length + '. Check for missing or extra lines.' };
  }
  const y = rows.findIndex(line => line.length !== WIDTH);
  if (y >= 0) {
    const count = rows[y].length;
    return { error: 'Row ' + y + ' has ' + count + ' characters. Use 16, including dots for sky.' };
  }
  for (let row = 0; row < HEIGHT; row++) {
    const col = rows[row].search(/[^.#D*AB]/);
    if (col >= 0) {
      return { error: 'Unknown tile at ' + point([col, row]) + '. Use . # D * A B with no spaces.', cell: [col, row] };
    }
  }
  return null;
}

export function readChart(text) {
  const rows = chartRows(text);
  const issue = formatIssue(rows);
  if (issue) throw new Error(issue.error);
  return rows;
}

// Lesson 26 makes the decision. Locate the first example of the reported problem.
export function explainIssue(status, rows) {
  if (status === 'dock') {
    const docks = positions(rows, 'D');
    return { error: 'Found ' + docks.length + ' docks. Use the Dock brush to place a single home ring.',
      cell: docks[1] || docks[0] };
  }
  if (status === 'lights') {
    const lights = positions(rows, '*');
    return { error: lights.length ? 'There are ' + lights.length + ' embers. Paint Sky over extras to keep at most 16.'
      : 'Choose Ember and place your first light. Each chart needs 1 to 16.', cell: lights[16] };
  }
  if (status === 'gate') {
    const markers = [...positions(rows, 'D'), ...positions(rows, '*')];
    for (const gate of [...positions(rows, 'A'), ...positions(rows, 'B')]) {
      const nearby = markers.find(([x, y]) => Math.abs(x - gate[0]) <= 1 && Math.abs(y - gate[1]) <= 1);
      if (nearby) return {
        cell: gate,
        error: 'Gate ' + point(gate) + ' touches ' + point(nearby) +
          '. Leave one tile between a gate and any dock or ember, even diagonally.',
      };
    }
  }
  return { error: 'The chart check returned ' + status + '. Check your rule from lesson 26.' };
}

export function chartStatus(plan) {
  if (plan.error) return plan.error;
  if (plan.blocked.length) {
    const [id, reason] = plan.blocked[0];
    const problem = {
      out: 'no way out. Connect it to the dock through sky or a blue gate.',
      back: 'no way back. Open a return through sky or an amber gate.',
      both: 'no route either way. Look for a break in the wall that can serve both crossings.',
    };
    const count = plan.blocked.length;
    return (count > 1 ? count + ' blocked deliveries. ' : '') +
      'Ember ' + id + ' at ' + point(plan.embers[id - 1]) + ' has ' + problem[reason];
  }
  if (!plan.routes.length) return 'Finish the itinerary rule in lesson 30 to unlock custom flights.';
  return plan.total + ' tile moves for all deliveries. Visit in order · ' +
    plan.routes.map(r => r.id).join(' → ') + '.';
}

export function canFly(plan) {
  return !plan.error && !plan.blocked.length && plan.routes.length === plan.embers.length &&
    plan.routes.length > 0;
}

// Try a one-cell opening for the first blocked trip, starting near the dock's
// row. Require proof from the same two searches that power the route preview.
export function findOpening(rows, plan, analyse) {
  if (!plan.blocked?.length) return null;
  const [id, why] = plan.blocked[0];
  const dock = positions(rows, 'D')[0];
  const gates = why === 'both' ? ['.'] : [why === 'out' ? 'B' : 'A', '.'];
  const walls = positions(rows, '#').sort((a, b) =>
    Math.abs(a[1] - dock[1]) - Math.abs(b[1] - dock[1]));
  for (const mark of gates) {
    const tiles = mark === '.' ? [...walls, ...positions(rows, 'A'), ...positions(rows, 'B')] : walls;
    for (const [x, y] of tiles) {
      const candidate = rows.slice();
      candidate[y] = rows[y].slice(0, x) + mark + rows[y].slice(x + 1);
      const next = analyse(candidate);
      if (next.routes?.some(r => r.id === id) && next.blocked.length < plan.blocked.length) {
        return { x, y, mark, id, remaining: next.blocked.length };
      }
    }
  }
  return null;
}

// Convert each straight section to one rest-to-rest move. The test pilot
// enforces its ordinary size and time limits and runs the actual game ticks.
export function routeTape(plan) {
  if (!canFly(plan)) throw new Error(chartStatus(plan));
  const words = [];
  for (const trip of plan.routes) {
    for (const path of [trip.out, trip.back]) {
      if (path.length < 2) throw new Error('Check the route and turns rules in lessons 28 and 29.');
      for (let i = 1; i < path.length; i++) {
        const dx = path[i][0] - path[i - 1][0], dy = path[i][1] - path[i - 1][1];
        if (!!dx === !!dy) throw new Error('Each steering move needs one straight segment.');
        const key = dx ? (dx > 0 ? 'R' : 'L') : (dy > 0 ? 'D' : 'U');
        words.push(key + (Math.abs(dx) + Math.abs(dy)));
      }
    }
  }
  const tape = words.join(' ');
  parseTape(tape);
  return tape;
}

// Fill the cells between pointer samples. A fast drag should not leave gaps.
export function stroke([x, y], [toX, toY]) {
  const dx = toX - x, dy = toY - y;
  const count = Math.max(Math.abs(dx), Math.abs(dy));
  const cells = [];
  for (let i = 1; i <= count; i++) {
    cells.push([x + Math.round(dx * i / count), y + Math.round(dy * i / count)]);
  }
  return cells;
}

export function pointAt(rect, pointer) {
  if (!rect.width || !rect.height) return null;
  const x = Math.floor((pointer.clientX - rect.left) * WIDTH / rect.width);
  const y = Math.floor((pointer.clientY - rect.top) * HEIGHT / rect.height);
  return x >= 0 && x < WIDTH && y >= 0 && y < HEIGHT ? [x, y] : null;
}

export const workshopMarkup = `
  <details class="ef-editor ef-workshop">
    <summary>Chart workshop · Design a level</summary>
    <p>Draw a harbour for the ferry or try the repair puzzle. Place a dock and 1–16 embers. An empty ferry passes through blue gates and a loaded one through amber. Leave at least one tile between a gate and any dock or ember, even diagonally. Workshop flights have no drones.</p>
    <div class="ef-row ef-tools">
      <button type="button" class="ef-new">New chart</button>
      <button type="button" class="ef-puzzle">Repair puzzle</button>
      <button type="button" class="ef-restore">Restore example</button>
    </div>
    <div class="ef-paint" role="group" aria-label="Choose a tile brush">
      ${Object.entries(names).map(([symbol, name], i) =>
        `<button type="button" data-tile="${symbol}" aria-keyshortcuts="${i + 1}" title="${name} · key ${i + 1}"><span>${symbol}</span> ${name}</button>`).join('')}
    </div>
    <canvas class="ef-board" width="640" height="320" tabindex="0" role="application"
      aria-label="Chart editor. Arrow keys move. Space paints. Number keys 1 to 6 select a brush."></canvas>
    <div class="ef-row ef-history">
      <span class="ef-coordinates" role="status"></span>
      <button type="button" class="ef-undo">Undo</button>
      <button type="button" class="ef-redo">Redo</button>
    </div>
    <small>Tap to paint. Drag Stone or Sky to draw a line. On the board, arrows move, Space paints and keys 1–6 select brushes in order. Coordinates start at (0, 0) in the top left.</small>
    <details class="ef-fine">
      <summary>Paint by coordinates</summary>
      <div class="ef-row">
        <label>Column <select class="ef-x"></select></label>
        <label>Row <select class="ef-y"></select></label>
        <button type="button" class="ef-place">Paint tile</button>
      </div>
    </details>
    <p class="ef-feedback" role="status"></p>
    <div class="ef-check">
      <p class="ef-report" role="status"></p>
      <button type="button" class="ef-hint" hidden>Find an opening</button>
      <div class="ef-routes">
        <div class="ef-row">
          <select class="ef-plot" aria-label="Preview a delivery"></select>
          <select class="ef-leg" aria-label="Preview a leg">
            <option value="out">Outward</option>
            <option value="back">Return</option>
          </select>
          <label><input class="ef-distances" type="checkbox"> Show distances</label>
        </div>
        <small class="ef-turns"></small>
      </div>
      <div class="ef-actions">
        <button type="button" class="ef-test">Test flight</button>
        <button type="button" class="ef-replay">Replay planned flight</button>
      </div>
      <small>Test flight loads a copy above. Press Launch to fly it. Replay sends the route to Test pilot below.</small>
    </div>
    <div class="ef-row">
      <button type="button" class="ef-save">Download chart</button>
      <button type="button" class="ef-open">Open chart</button>
      <input type="file" class="ef-file" accept=".txt,text/plain" hidden>
      <button type="button" class="ef-copy">Copy chart</button>
    </div>
    <small>Save your draft before leaving. Files are plain text and stay on your device. Open the kit’s LEVELS.md for design challenges.</small>
    <details class="ef-source">
      <summary>Edit or paste the eight rows</summary>
      <textarea class="ef-map" wrap="off" rows="8" aria-label="Chart rows" autocapitalize="off"
        spellcheck="false" autocomplete="off" maxlength="480"></textarea>
      <small>Use 16 characters per row. Sky . · Stone # · Dock D · Ember * · Amber A · Blue B</small>
    </details>
  </details>`;


// Draw in a fixed pixel grid. Put the symbols over the route so the
// meaning of each gate stays legible even with colours disabled.
const navy = '#111332', white = '#fffdef', cyan = '#43f9e9';
const palette = { '.': '#192346', '#': '#405677', D: cyan, '*': '#ffcb57', A: '#f6a742', B: '#7ab4ff' };

function drawBoard(canvas, rows, path, field, highlight, cursor) {
  const ctx = canvas.getContext('2d');
  const size = canvas.width / WIDTH;
  const mid = v => (v + 0.5) * size;
  function rect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }
  function frame([x, y], color, gap) {
    const left = size * x + gap, top = size * y + gap, span = size - gap * 2;
    rect(left, top, span, 3, color);
    rect(left, top + span - 3, span, 3, color);
    rect(left, top, 3, span, color);
    rect(left + span - 3, top, 3, span, color);
  }
  rect(0, 0, canvas.width, canvas.height, navy);
  ctx.textAlign = 'center';
  const symbols = [];
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const mark = rows[y]?.[x];
      const left = size * x, top = size * y;
      const cost = field?.[y]?.[x];
      const background = mark === '.' && cost >= 0 ? '#1a5961' : palette[mark] || '#fa7388';
      rect(left + 1, top + 1, size - 2, size - 2, background);
      if (mark === '#') {
        rect(left + 1, top + 1, size - 2, 4, '#8ddccf');
        rect(left + 1, top + size - 6, size - 2, 5, '#243455');
        rect(left + 6, top + 9, 9, 4, '#5c7698');
      } else if (mark !== '.') {
        symbols.push([x, y, mark || '?', background]);
        if (mark === 'A' || mark === 'B') {
          for (const offset of [4, size - 7]) rect(left + offset, top + 4, 3, size - 8, navy);
        }
      } else if (field) {
        const text = cost >= 0 ? String(cost) : '×';
        ctx.fillStyle = white;
        ctx.font = 'bold ' + (text.length >= 3 ? 17 : 21) + 'px monospace';
        ctx.fillText(text, mid(x), mid(y) + 8);
      } else {
        rect(mid(x) - 1, mid(y) - 1, 2, 2, '#5c7698');
      }
    }
  }
  if (!field && path.length >= 2) {
    ctx.beginPath();
    for (const [x, y] of path) ctx.lineTo(mid(x), mid(y));
    ctx.strokeStyle = navy;
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.strokeStyle = white;
    ctx.lineWidth = 4;
    ctx.setLineDash([6, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
    for (const [x, y] of path.slice(1, -1)) rect(mid(x) - 5, mid(y) - 5, 10, 10, white);
  }
  for (const [x, y, mark, background] of symbols) {
    const dock = mark === 'D';
    rect(mid(x) - 12, mid(y) - 13, 24, 26, dock ? navy : background);
    ctx.fillStyle = dock ? cyan : navy;
    ctx.font = 'bold 27px monospace';
    ctx.fillText(mark, mid(x), mid(y) + (mark === '*' ? 13 : 9));
  }
  if (highlight) {
    frame(highlight, '#ff5979', 0);
    frame(highlight, navy, 3);
  }
  if (cursor) {
    frame(cursor, navy, 1);
    frame(cursor, white, 4);
  }
}

export function workshop(root, rules, listen, fly, pause, example, analyse) {
  const at = name => root.querySelector('.ef-' + name);
  const editor = at('workshop'), board = at('board'), data = at('map');
  const plot = at('plot'), leg = at('leg'), overlay = at('distances');
  const report = at('report'), note = at('feedback'), hint = at('hint');
  const launch = at('test'), replay = at('replay'), copy = at('copy');
  const undo = at('undo'), redo = at('redo'), open = at('file');
  const col = at('x'), row = at('y');
  const brushes = [...root.querySelectorAll('.ef-paint button')];
  const past = [], future = [];
  let brush = '#', rows, plan, entries = [], cursor = [0, 0], drag;
  let version = 0, current = example.join('\n');
  const focus = () => board.focus({ preventScroll: true });
  const feedback = message => { note.textContent = message; };
  const ready = () => canFly(plan);
  const selected = () => entries[Number(plot.value)];
  const field = () => plan.fields?.[leg.value];

  function draw() {
    const [x, y] = cursor;
    col.value = String(x);
    row.value = String(y);
    const mark = rows[y]?.[x];
    const cost = field()?.[y]?.[x];
    let description = point(cursor) + ' · ' + (names[mark] || 'Unknown');
    if (overlay.checked && cost !== undefined) {
      description += cost < 0 ? ' · unreachable' : ' · ' + cost + (cost === 1 ? ' move' : ' moves');
    }
    at('coordinates').textContent = description;
    const route = selected();
    const path = route?.[leg.value] || [];
    const blocked = plan.blocked?.find(([id]) => id === route?.id);
    const problem = plan.cell || (blocked && plan.embers[blocked[0] - 1]);
    drawBoard(board, rows, path, overlay.checked ? field() : null, problem, cursor);
    at('turns').textContent = overlay.checked
      ? 'Moves from the dock · × means unreachable. Move the cursor to read a tile. ' +
        (leg.value === 'out' ? 'Empty ferry · amber blocks.' : 'Loaded ferry · blue blocks.')
      : path.length ? 'Waypoints · ' + path.map(point).join(' → ')
        : 'No route for this leg. Show distances to see where the ferry can travel.';
  }

  function refresh() {
    rows = chartRows(current);
    version++;
    feedback('');
    copy.textContent = 'Copy chart';
    undo.disabled = !past.length;
    redo.disabled = !future.length;
    const previous = selected();
    const issue = formatIssue(rows);
    at('save').disabled = !!issue;
    plan = issue || analyse(rows);
    plot.replaceChildren();
    entries = [];
    if (!plan.error) {
      // Even an impossible delivery may have one useful leg to inspect.
      for (const [id] of plan.blocked) {
        const [x, y] = plan.embers[id - 1];
        const { out, back } = plan.fields;
        entries.push({ id, a: out[y][x], b: back[y][x],
          out: rules.turns(rules.traceRoute(out, x, y)),
          back: rules.turns(rules.traceRoute(back, x, y)).reverse() });
      }
      entries.push(...plan.routes);
      const distance = n => n < 0 ? '×' : n;
      entries.forEach(({id, a, b}, i) => {
        plot.add(new Option('Ember ' + id + ' at ' + point(plan.embers[id - 1]) + ' · ' +
          distance(a) + ' out, ' + distance(b) + ' back', String(i)));
      });
      if (entries.length) {
        const keep = entries.findIndex(r => r.id === previous?.id);
        plot.value = String(plan.blocked.length || keep < 0 ? 0 : keep);
      }
    }
    report.textContent = chartStatus(plan);
    hint.hidden = !plan.blocked?.length;
    launch.disabled = replay.disabled = !ready();
    at('routes').hidden = !entries.length;
    draw();
  }

  function change(text, record = true) {
    if (text === current) return;
    if (record) {
      past.push(current);
      if (past.length > 80) past.shift();
      future.length = 0;
    }
    current = text;
    if (data.value !== text) data.value = text;
    refresh();
  }

  function restore(from, to) {
    if (!from.length) return;
    to.push(current);
    change(from.pop(), false);
  }

  function selectBrush(mark) {
    brush = mark;
    for (const button of brushes) {
      button.setAttribute('aria-pressed', String(button.dataset.tile === brush));
    }
  }

  function paint(cells, mark = brush) {
    if (formatIssue(rows)) {
      at('source').open = true;
      feedback('Fix the text rows before painting, or choose New chart.');
      return;
    }
    let next = rows;
    if (positions(next, 'D').length !== 1) {
      if (mark !== 'D') {
        feedback('Use the Dock brush to place one home ring first.');
        return;
      }
      // Restore the one-dock precondition of lesson 25 after a text edit.
      const [x, y] = cells[0];
      next = rows.map((line, i) => {
        const sky = line.replaceAll('D', '.');
        return i === y ? sky.slice(0, x) + 'D' + sky.slice(x + 1) : sky;
      });
    } else {
      for (const [x, y] of cells) next = rules.paint(next, x, y, mark);
    }
    const text = next.join('\n');
    if (text === current) {
      draw();
      if (rows[cursor[1]][cursor[0]] === 'D' && mark !== 'D') {
        feedback('Move the dock with the Dock brush. Other brushes leave it in place.');
      } else if (rows[cursor[1]][cursor[0]] !== mark) {
        feedback('Finish the paint rule from lesson 25 to edit with brushes.');
      }
      return;
    }
    change(text, !drag?.recorded);
    if (drag) drag.recorded = true;
  }

  for (const button of brushes) listen(button, 'click', () => selectBrush(button.dataset.tile));
  for (let i = 0; i < WIDTH; i++) col.add(new Option(i, i));
  for (let i = 0; i < HEIGHT; i++) row.add(new Option(i, i));
  for (const picker of [col, row]) listen(picker, 'change', () => {
    cursor = [Number(col.value), Number(row.value)];
    draw();
  });
  listen(at('place'), 'click', () => paint([cursor]));
  listen(board, 'keydown', event => {
    if (drag || event.altKey) return;
    const key = event.key.toLowerCase();
    if (event.ctrlKey || event.metaKey) {
      if (key !== 'z' && key !== 'y') return;
      event.preventDefault();
      if (event.shiftKey || key === 'y') restore(future, past);
      else restore(past, future);
      return;
    }
    const moves = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] };
    const delta = moves[key];
    if (delta) {
      cursor = [Math.max(0, Math.min(WIDTH - 1, cursor[0] + delta[0])),
        Math.max(0, Math.min(HEIGHT - 1, cursor[1] + delta[1]))];
      draw();
    } else if (/^[1-6]$/.test(key)) {
      selectBrush(marks[Number(key) - 1]);
      feedback(names[brush] + ' brush selected.');
    } else if ([' ', 'enter', 'backspace', 'delete'].includes(key)) {
      paint([cursor], key === 'delete' || key === 'backspace' ? '.' : brush);
    } else return;
    event.preventDefault();
  });

  const locate = event => pointAt(board.getBoundingClientRect(), event);
  listen(board, 'pointerdown', event => {
    const cell = locate(event);
    if (drag || event.button !== 0 || !cell) return;
    event.preventDefault();
    focus();
    board.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, mark: brush, recorded: false };
    cursor = cell;
    paint([cell]);
  });
  listen(board, 'pointermove', event => {
    if (!drag || drag.id !== event.pointerId || !['.', '#'].includes(drag.mark)) return;
    const cell = locate(event);
    if (!cell) return;
    const cells = stroke(cursor, cell);
    if (!cells.length) return;
    cursor = cell;
    paint(cells, drag.mark);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    listen(board, type, event => { if (drag?.id === event.pointerId) drag = null; });
  }

  listen(editor, 'toggle', () => { if (editor.open) pause(); });
  listen(data, 'input', () => change(data.value));
  listen(plot, 'change', draw);
  listen(leg, 'change', draw);
  listen(overlay, 'change', draw);
  listen(undo, 'click', () => restore(past, future));
  listen(redo, 'click', () => restore(future, past));
  listen(at('new'), 'click', () => {
    cursor = [8, 3];
    change(blank.join('\n'));
    selectBrush('*');
    draw();
    feedback('One dock is ready. Paint your first ember.');
  });
  listen(at('puzzle'), 'click', () => {
    change(puzzle.join('\n'));
    feedback('Repair puzzle · Keep the blue gate. Add one amber gate so the ferry can return.');
  });
  listen(at('restore'), 'click', () => change(example.join('\n')));
  listen(hint, 'click', () => {
    const idea = findOpening(rows, plan, analyse);
    if (!idea) {
      feedback('No single opening found for this ember. Show distances, then clear a path through the unreachable area.');
      return;
    }
    cursor = [idea.x, idea.y];
    selectBrush(idea.mark);
    draw();
    feedback('Try ' + names[idea.mark] + ' at ' + point(cursor) + ' to connect ember ' + idea.id +
      '. ' + (idea.remaining ? 'Other trips still need work.' : 'That one change connects every delivery.') +
      ' Press Space on the board or use Paint tile to try it.');
    at('fine').open = true;
    board.scrollIntoView({ block: 'center' });
    focus();
  });

  listen(at('save'), 'click', () => {
    const file = new Blob([rows.join('\n') + '\n'], { type: 'text/plain;charset=utf-8' });
    const link = document.createElement('a');
    link.download = 'ember-ferry.txt';
    link.href = URL.createObjectURL(file);
    try {
      link.click();
      feedback('Download requested for ember-ferry.txt. Use Open chart to load it in another copy.');
    } finally {
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    }
  });
  listen(at('open'), 'click', () => open.click());
  listen(open, 'change', async () => {
    const file = open.files[0];
    open.value = '';
    if (!file) return;
    const before = version;
    try {
      if (file.size > fileLimit) throw new Error('Choose a plain-text chart up to 512 bytes.');
      const imported = readChart(await file.text());
      if (version !== before) throw new Error('The draft changed. Open the file again to replace it.');
      change(imported.join('\n'));
      feedback('Chart opened. Check the routes before flying.');
    } catch (error) {
      feedback('File skipped. ' + error.message);
    }
  });
  listen(copy, 'click', async () => {
    const before = version;
    try {
      await navigator.clipboard.writeText(current);
      if (version === before) copy.textContent = 'Copied';
    } catch {
      at('source').open = true;
      data.focus();
      data.select();
      copy.textContent = 'Copy the selected rows';
    }
  });
  listen(launch, 'click', () => {
    if (!ready()) return;
    pause();
    fly(rows.slice());
  });
  listen(at('edit'), 'click', () => {
    pause();
    editor.open = true;
    board.scrollIntoView({ block: 'center' });
    focus();
  });
  listen(replay, 'click', () => {
    if (!ready()) return;
    try {
      const tape = routeTape(plan);
      pause();
      root.dispatchEvent(new CustomEvent('ember-replay', { detail: { rows: rows.slice(), tape } }));
    } catch (error) {
      feedback(error.message + ' Manual test flight is still available.');
    }
  });

  selectBrush(brush);
  data.value = current;
  refresh();
}
