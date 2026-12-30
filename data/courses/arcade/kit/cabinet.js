// Ember Ferry. The numbered rules in rules.js are the programs you build.
// The simulation, renderer and controls are separate so you can test a
// flight in Node without a window or a running animation.
const COLS = 16, ROWS = 8, TILE = 12;
const W = COLS * TILE, H = ROWS * TILE, STRIP = 12;
const HX = 16, HY = 12; // Half of the ferry hitbox in quarter pixels.
const RADIUS = 16;

// A rail specifies [axis, fixed tile, low tile, high tile, speed, offset].
// Both speed (per tick) and offset use quarter pixels.
export const charts = [
  {
    name: 'First light',
    rows: [
      '................',
      '.....##.........',
      '.....###........',
      '................',
      '..D..........*..',
      '................',
      '.........###....',
      '.........##.....',
    ],
    rails: [],
  },
  {
    name: 'Cinder bridge',
    rows: [
      '................',
      '.............*..',
      '...##...........',
      '...####.........',
      '.D.......####...',
      '...........##...',
      '.............*..',
      '................',
    ],
    rails: [['y', 8, 1, 6, 3, 90]],
  },
  {
    name: 'The switchback',
    rows: [
      '.......#........',
      '.......B........',
      '.......#.....*..',
      '...##..###......',
      '.D..####........',
      '.......#.....*..',
      '.......A........',
      '.......#........',
    ],
    rails: [['y', 11, 1, 6, 4, 0]],
  },
  {
    name: 'Twilight locks',
    rows: [
      '.....#....#.....',
      '.....B..*.#.....',
      '.....#....A...*.',
      '.D...#....#.....',
      '.....#..###.....',
      '.....#....B.....',
      '.....A....#..*..',
      '.....#....#.....',
    ],
    rails: [['y', 3, 1, 6, 3, 25], ['y', 12, 1, 6, 4, 145]],
  },
];

// Part 1. Simulate the world in quarter pixels. Only drawing uses pixels.
function centre(rules, x, y) {
  const [px, py] = rules.cellCenter(x, y, TILE);
  return [4 * px, 4 * py];
}

export function startChart(rules, chart, number = 1, count = 1, hulls = 3, score = 0) {
  const objects = rules.markers(chart.rows);
  // A fallback marker lets you test rule 1 before writing the map reader.
  const [col, row] = objects.find(([, , t]) => t === 'D') || [2, 4];
  const dock = centre(rules, col, row);
  const embers = objects.filter(([, , t]) => t === '*').map(([x, y], i) =>
    [...centre(rules, x, y), i + 1]
  );
  return {
    chart, number, count, hulls, score, objects, dock, embers,
    x: dock[0], y: dock[1], vx: 0, vy: 0, facing: 1,
    ticks: 0, trip: 0, lastTrip: null, input: 0, shield: 0, held: 0, bank: 0,
    mode: 'ready', event: 'none', burst: null, trail: [],
  };
}

function picked(g, id) {
  return g.held === id || (g.bank & (1 << (id - 1))) !== 0;
}

function delivered(g) {
  return g.embers.filter(([, , id]) => g.bank & (1 << (id - 1))).length;
}

function drones(g, rules) {
  return g.chart.rails.map(([axis, fixed, lo, hi, speed, offset]) => {
    const at = i => centre(rules, i, i)[0];
    const p = rules.patrol(at(lo), at(hi), speed, offset, g.ticks);
    return axis === 'x' ? [p, at(fixed)] : [at(fixed), p];
  });
}

function move(rules, solids, axis, position, velocity, other) {
  const horizontal = axis === 'x';
  const half = horizontal ? HX : HY;
  const span = 4 * (horizontal ? W : H);
  const [goal, speed] = rules.advance(position, velocity, half, span);
  const walls = rules.wallSpans(solids, axis, other, horizontal ? HY : HX);
  const [actual, blocked] = rules.sweep(position, goal, half, walls);
  return [actual, blocked ? 0 : speed];
}

export function tick(g, rules, mask) {
  g.ticks++;
  g.trip++;
  g.input = mask;
  g.trail.unshift([g.x, g.y]);
  if (g.trail.length > 6) g.trail.pop();

  // Apply thrust, then solve the two axes in order.
  const [dx, dy] = rules.steer(mask);
  const limit = dx && dy ? 4 : 6;
  if (dx) g.facing = dx;
  g.vx = rules.thrust(g.vx, dx, limit);
  g.vy = rules.thrust(g.vy, dy, limit);
  const solids = rules.blockers(g.objects, !!g.held);
  [g.x, g.vx] = move(rules, solids, 'x', g.x, g.vx, g.y);
  [g.y, g.vy] = move(rules, solids, 'y', g.y, g.vy, g.x);

  // Sample every contact before changing any cargo or health values.
  const hull = [g.x - HX, g.y - HY, 2 * HX, 2 * HY];
  const danger = drones(g, rules).some(([x, y]) =>
    rules.overlaps(hull, [x - 16, y - 12, 32, 24])
  );
  const available = g.embers.filter(([, , id]) => !picked(g, id));
  const candidate = rules.nearest(g.x, g.y, RADIUS, available);
  const home = rules.nearest(g.x, g.y, RADIUS, [[...g.dock, 1]]) === 1;
  g.event = rules.contact(g.shield, danger, g.held, home, candidate);
  [g.held, g.bank] = rules.transfer(g.held, g.bank, g.event, candidate);
  [g.hulls, g.shield] = rules.hullStep(g.hulls, g.shield, g.event);

  if (g.event !== 'none') {
    g.burst = { x: g.x, y: g.y, start: g.ticks, event: g.event };
  }
  if (g.event === 'hit') {
    [g.x, g.y] = g.dock;
    g.vx = g.vy = 0;
    g.trail = [];
  } else if (g.event === 'drop') {
    const last = delivered(g) === g.embers.length;
    g.score = rules.deliveryScore(g.score, g.trip, g.hulls, last);
    g.lastTrip = g.trip;
    g.trip = 0;
  }
  g.mode = rules.flightResult(g.hulls, g.bank, g.embers.length, g.number, g.count);
}

// Part 2. Test both directions of travel in a workshop chart.
export function planChart(rules, rows) {
  if (rows.length !== ROWS || rows.some(line => line.length !== COLS)) {
    return { error: 'Use exactly eight rows of sixteen characters.' };
  }
  const errors = {
    shape: 'Every chart row must have the same length.',
    symbol: 'Use only . # A B D and * with no spaces.',
    dock: 'Place exactly one home ring (D).',
    lights: 'Place between one and sixteen embers (*).',
    gate: 'Keep one tile of separation between gates and the dock or an ember, even diagonally.',
  };
  const status = rules.inspectChart(rows);
  if (status !== 'ok') return { error: errors[status] };
  const objects = rules.markers(rows);
  const dock = objects.find(([, , t]) => t === 'D');
  const embers = objects.filter(([, , t]) => t === '*').map(([x, y]) => [x, y]);
  if (!dock || !embers.length) return { error: 'The planner needs a dock and an ember.' };
  const out = rules.distanceField(rows, dock[0], dock[1], false);
  const back = rules.distanceField(rows, dock[0], dock[1], true);
  const [visits, blocked, total] = rules.itinerary(embers, out, back);
  const routes = visits.map(([id, a, b]) => {
    const [x, y] = embers[id - 1];
    return {
      id, a, b,
      out: rules.turns(rules.traceRoute(out, x, y)),
      back: rules.turns(rules.traceRoute(back, x, y)).reverse(),
    };
  });
  return { embers, routes, blocked, total };
}

// Part 3. Pixel art. These shapes, palettes and terrain are yours to edit.
// The first palette digit is an outline. A dot is transparent.
const ferry = [
  '....00000...',
  '...0122220..',
  '0..01335520.',
  '100114444110',
  '311111111120',
  '04444444400.',
  '.00000000...',
  '...33.33....',
];
const drone = [
  '0..0....0..0',
  '30.033330.03',
  '130333333031',
  '033001100330',
  '.0333113330.',
  '..03033030..',
  '..30.00.03..',
  '.0........0.',
];
const flame = [
  '....1...',
  '...11...',
  '..123.1.',
  '.123211.',
  '.123321.',
  '.123321.',
  '..1221..',
  '...11...',
];
const digits = [
  '111101101101111', '010110010010111', '111001111100111',
  '111001111001111', '101101111001001', '111100111001111',
  '111100111101111', '111001010010010', '111101111101111',
  '111101111001111',
];
const navy = '#111332', cyan = '#43f9e9', gold = '#ffcb57', white = '#fffdef', red = '#ff5979';
const shipPaint = [navy, white, '#c7ecff', '#ffc152', '#4ba7da', '#1860a1'];
const sparks = [navy, '#ff7639', gold, '#ffffbb'];
const hazards = [navy, white, '#e45186', red];

function skyBackdrop() {
  const layer = document.createElement('canvas');
  layer.width = W;
  layer.height = H;
  const pen = layer.getContext('2d');
  function rect(x, y, w, h, colour) {
    pen.fillStyle = colour;
    pen.fillRect(x, y, w, h);
  }
  // Horizontal colour bands, a striped sun and three distant ridgelines.
  const sky = ['#15173c', '#1e2151', '#302761', '#492f71', '#713978',
    '#954578', '#bd5578', '#e27276', '#ee946f', '#f3a974'];
  sky.forEach((colour, i) => rect(0, i * 9, W, 10, colour));
  for (let i = 0; i < 53; i++) {
    const x = (i * 73 + 37) % W;
    const y = (i * i * 13 + i * 23 + 3) % 43;
    rect(x, y, 1, 1, i % 4 ? '#957caa' : '#ffc9c7');
    if (i % 17 === 0) rect(x - 1, y, 3, 1, '#ffc9c7');
  }
  for (let dy = -15; dy <= 15; dy++) {
    const r = Math.floor(Math.sqrt(15 * 15 - dy * dy));
    if (dy <= 0 || dy % 4) rect(144 - r, 49 + dy, 2 * r + 1, 1, dy < 0 ? '#ffe59c' : '#ffb576');
  }
  for (const [x, y, w] of [[9, 41, 22], [24, 39, 29], [121, 52, 18], [156, 48, 24], [111, 54, 12]]) {
    rect(x, y, w, 1, '#d8728e');
  }
  function ridge(peaks, colour) {
    const step = W / (peaks.length - 1);
    for (let x = 0; x < W; x++) {
      const i = Math.floor(x / step);
      const slope = (peaks[i + 1] - peaks[i]) / step;
      const y = Math.floor(peaks[i] + (x - i * step) * slope);
      rect(x, y, 1, H - y, colour);
    }
  }
  ridge([55, 68, 56, 63, 51, 69, 64, 73, 57, 68, 48, 58, 52], '#6c4077');
  ridge([62, 56, 73, 62, 70, 55, 65, 77, 71, 76, 62, 69, 55], '#402d63');
  ridge([66, 75, 68, 77, 75, 81, 77, 80, 75, 67, 74, 80, 71], '#29204b');
  rect(0, 83, W, 13, '#211c40');
  for (let i = 0; i < 42; i++) {
    const x = (i * 67) % W;
    const y = 84 + (i * 7) % 12;
    rect(x, y, 1 + i % 7, 1, x > 130 && x < 159 ? '#c16a84' : '#523970');
  }
  return layer;
}

function draw(ctx, sky, g, rules, view) {
  const rect = (x, y, w, h, colour) => {
    ctx.fillStyle = colour;
    ctx.fillRect(x, y, w, h);
  };
  function box(x, y, w, h, colour) {
    const clipped = rules.clipRect(x, y, w, h, W, H);
    if (clipped.length) rect(...clipped, colour);
  }
  function sprite(rows, x, y, palette, mirror = false) {
    rows.forEach((line, j) => {
      for (const [start, length, ink] of rules.spriteRuns(line)) {
        const dx = mirror ? line.length - start - length : start;
        box(x + dx, y + j, length, 1, palette[ink]);
      }
    });
  }
  function outline(x, y, w, h, colour) {
    box(x, y, w, 1, colour);
    box(x, y + h - 1, w, 1, colour);
    box(x, y, 1, h, colour);
    box(x + w - 1, y, 1, h, colour);
  }
  function captureCircle(x, y, colour) {
    const radius = RADIUS / 4;
    for (let a = 0; a < 24; a++) {
      const angle = Math.PI * a / 12;
      box(x + Math.round(radius * Math.cos(angle)), y + Math.round(radius * Math.sin(angle)), 1, 1, colour);
    }
  }
  function number(value, width, x, colour) {
    const text = rules.digits(value, width);
    for (let n = 0; n < text.length; n++) {
      const pixels = digits[Number(text[n])];
      for (let i = 0; i < 15; i++) {
        if (pixels[i] === '1') rect(x + n * 4 + i % 3, 3 + Math.floor(i / 3), 1, 1, colour);
      }
    }
  }

  // The HUD has its own origin. Little marks stand for hulls, cargo and points.
  rect(0, 0, W, STRIP, '#0e102b');
  rect(0, STRIP - 1, W, 1, '#49376a');
  for (let i = 0; i < 3; i++) {
    const x = 5 + i * 9;
    const colour = i < g.hulls ? red : '#4e456d';
    rect(x, 3, 2, 1, colour);
    rect(x + 3, 3, 2, 1, colour);
    rect(x, 4, 5, 2, colour);
    rect(x + 1, 6, 3, 1, colour);
    rect(x + 2, 7, 1, 1, colour);
  }
  for (let i = 0; i < g.count; i++) rect(38 + 6 * i, 4, 4, 3, i < g.number ? cyan : '#46466c');
  rect(76, 4, 5, 3, gold);
  rect(77, 3, 3, 5, gold);
  number(delivered(g), 2, 85, white);
  for (let i = 0; i < 5; i++) rect(97 - Math.floor(i / 2), 3 + i, 1, 1, '#9995bd');
  number(g.embers.length, 2, 101, white);
  rect(125, 4, 16, 3, '#504469');
  if (g.shield) rect(125, 4, Math.ceil(g.shield * 16 / 75), 3, cyan);
  number(g.score, 5, 168, gold);

  ctx.save();
  ctx.translate(0, STRIP);
  ctx.drawImage(sky, 0, 0);
  const pulse = view.quiet ? 1 : rules.pulseFrame(g.ticks, 7, 3);
  const solids = new Set(rules.blockers(g.objects, !!g.held).map(([x, y]) => y * COLS + x));
  for (const [col, row, tile] of g.objects) {
    const x = col * TILE, y = row * TILE;
    if (tile === '#') {
      const mask = rules.rockMask(g.chart.rows, col, row);
      box(x, y, TILE, TILE, '#162546');
      box(x, y + 5, 9, 1, '#22375c');
      box(x + 4, y + 6, 1, 5, '#22375c');
      box(x + 6, y + 8, 3, 1, '#35426a');
      if (!(mask & 8)) box(x, y, 1, TILE, '#5d8daf');
      if (!(mask & 2)) box(x + 11, y, 1, TILE, '#0c142d');
      if (!(mask & 4)) {
        box(x, y + 10, TILE, 2, '#0b1635');
        box(x + 2, y + 11, 3, 1, '#6c5f97');
      }
      if (!(mask & 1)) {
        box(x, y, TILE, 1, '#8ddccf');
        box(x, y + 1, TILE, 2, '#387d8c');
        box(x + 2, y + 3, 3, 1, '#34637a');
      }
    }
    if (tile === 'A' || tile === 'B') {
      const ink = tile === 'A' ? gold : '#62dcff';
      if (solids.has(row * COLS + col)) {
        box(x, y, TILE, TILE, navy);
        for (let i = 1; i < 12; i += 4) box(x + i, y, 2, 12, ink);
        box(x, y, TILE, 1, ink);
        box(x, y + 11, TILE, 1, ink);
      } else {
        for (let i = 0; i < 12; i += 3) {
          box(x + i, y, 2, 1, ink);
          box(x + i, y + 11, 2, 1, ink);
        }
      }
    }
  }

  // Home is a bright beacon. The corners leave the centre visible.
  const [homeX, homeY] = rules.project(...g.dock);
  for (const u of [-1, 1]) {
    for (const v of [-1, 1]) {
      const x = homeX + 7 * u, y = homeY + 6 * v;
      box(x + (u > 0 ? -3 : 0), y, 4, 1, cyan);
      box(x, y + (v > 0 ? -3 : 0), 1, 4, cyan);
    }
  }
  box(homeX - 5, homeY + 4, 11, 2, navy);
  box(homeX - 4, homeY + 4, 9, 1, cyan);
  if (g.held) {
    for (let dy = 0; dy < 4; dy++) box(homeX - 3 + dy, homeY - 12 + dy + pulse, 7 - dy * 2, 1, cyan);
  }
  for (const [qx, qy, id] of g.embers) {
    if (picked(g, id)) continue;
    const [x, y] = rules.project(qx, qy);
    sprite(flame, x - 4, y - 4 - pulse, sparks);
    box(x - 6, y + 1, 1, 1, gold);
    box(x + 5, y - 2, 1, 1, white);
    box(x, y - 7 - pulse, 1, 1, gold);
    if (view.boxes) captureCircle(x, y, gold);
  }

  for (const [axis, fixed, lo, hi] of g.chart.rails) {
    const at = fixed * TILE + 6;
    for (let p = lo * TILE + 6; p <= hi * TILE + 6; p += 4) {
      if (axis === 'x') box(p, at, 1, 1, '#f995ad');
      else box(at, p, 1, 1, '#f995ad');
    }
  }
  for (const coords of drones(g, rules)) {
    const [x, y] = rules.project(...coords);
    sprite(drone, x - 6, y - 4, hazards);
    if (view.boxes) outline(x - 4, y - 3, 8, 6, red);
  }

  const [x, y] = rules.project(g.x, g.y);
  if (!view.quiet) {
    g.trail.forEach(([qx, qy], i) => {
      const [tx, ty] = rules.project(qx, qy);
      if (tx !== x || ty !== y) box(tx - 4 * g.facing, ty, 1, 1, i < 3 ? gold : '#ec816c');
    });
  }
  // A marker stays visible in the kit while the sprite reader is unfinished.
  box(x - 2, y - 1, 4, 2, white);
  sprite(ferry, x - 6, y - 4, shipPaint, g.facing < 0);
  if (g.held) {
    box(x - 2, y - 6, 4, 3, '#ff782f');
    box(x - 1, y - 7, 2, 3, gold);
    box(x, y - 6, 1, 1, white);
  }
  if (g.shield) outline(x - 7, y - 5, 15, 11, cyan);
  if (!view.quiet && g.burst && g.ticks - g.burst.start < 16) {
    const [bx, by] = rules.project(g.burst.x, g.burst.y);
    const age = g.ticks - g.burst.start;
    for (let i = 0; i < 10; i++) {
      const angle = Math.PI * 2 * i / 10;
      const r = 4 + age * (i % 2 ? 0.5 : 0.8);
      box(bx + Math.round(Math.cos(angle) * r), by + Math.round(Math.sin(angle) * r),
        1, 1, g.burst.event === 'hit' ? red : gold);
    }
  }

  if (view.grid) {
    ctx.globalAlpha = 0.35;
    for (let x = 0; x < W; x += TILE) box(x, 0, 1, H, white);
    for (let y = 0; y < H; y += TILE) box(0, y, W, 1, white);
    ctx.globalAlpha = 1;
  }
  if (view.boxes) {
    for (const n of solids) outline((n % COLS) * TILE, Math.floor(n / COLS) * TILE, TILE, TILE, '#b1ff92');
    outline(x - 4, y - 3, 8, 6, white);
    captureCircle(homeX, homeY, cyan);
  }
  ctx.restore();
}

// Replay from snapshots without touching the player's active game.
export function createViewer(canvas, rules) {
  const ctx = canvas.getContext('2d'), sky = skyBackdrop();
  return (state, boxes) => draw(ctx, sky, state, rules, {quiet: true, boxes, grid: boxes});
}

// Part 4. The chart editor uses the same coordinate convention as the game.
const names = { '.': 'Sky', '#': 'Stone', D: 'Dock', '*': 'Ember', A: 'Amber', B: 'Blue' };
const palette = { '.': '#1f2243', '#': '#48678d', D: cyan, '*': gold, A: '#f6a742', B: '#7ab4ff' };

function drawBoard(canvas, rows, path) {
  const ctx = canvas.getContext('2d');
  const size = canvas.width / COLS;
  ctx.fillStyle = navy;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.textAlign = 'center';
  ctx.font = 'bold 19px monospace';
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const c = rows[y]?.[x];
      ctx.fillStyle = Object.hasOwn(palette, c) ? palette[c] : red;
      ctx.fillRect(x * size + 1, y * size + 1, size - 2, size - 2);
      if (c !== '.' && c !== '#') {
        ctx.fillStyle = navy;
        ctx.fillText(c ?? '?', (x + 0.5) * size, y * size + 22);
      }
    }
  }
  if (path.length < 2) return;
  const centre = v => (v + 0.5) * size;
  ctx.beginPath();
  for (const [x, y] of path) ctx.lineTo(centre(x), centre(y));
  ctx.strokeStyle = white;
  ctx.lineWidth = 3;
  ctx.setLineDash([5, 4]);
  ctx.stroke();
  ctx.setLineDash([]);
  for (const [x, y] of path.slice(1, -1)) {
    ctx.fillStyle = white;
    ctx.fillRect(centre(x) - 4, centre(y) - 4, 8, 8);
  }
}

function workshop(root, rules, listen, fly, pause) {
  const at = selector => root.querySelector(selector);
  const editor = at('.ef-editor');
  const board = at('.ef-board');
  const data = at('.ef-map');
  const plot = at('.ef-plot');
  const leg = at('.ef-leg');
  const report = at('.ef-report');
  const launch = at('.ef-test');
  const undo = at('.ef-undo');
  const copy = at('.ef-copy');
  const brushes = [...root.querySelectorAll('.ef-paint button')];
  const history = [];
  let brush = '#', rows, plan;

  function showRoute() {
    const route = plan.routes?.[Number(plot.value)];
    const path = route?.[leg.value] || [];
    drawBoard(board, rows, path);
    at('.ef-turns').textContent = path.length
      ? 'Waypoints (column, row) · ' + path.map(([x, y]) => '(' + x + ', ' + y + ')').join(' → ')
      : '';
  }

  function refresh() {
    rows = data.value.replace(/\n$/, '').split('\n');
    copy.textContent = 'Copy chart';
    undo.disabled = !history.length;
    plan = planChart(rules, rows);
    const selected = plot.value;
    plot.replaceChildren();
    let message;
    if (plan.error) {
      message = plan.error;
    } else {
      plan.routes.forEach((route, i) => {
        const [x, y] = plan.embers[route.id - 1];
        plot.add(new Option('Ember ' + route.id + ' at (' + x + ', ' + y + ') · ' +
          route.a + ' out, ' + route.b + ' back', String(i)));
      });
      if (selected && Number(selected) < plan.routes.length) plot.value = selected;
      if (plan.blocked.length) {
        const reason = { out: 'no way out', back: 'no way back', both: 'blocked both ways' };
        message = plan.blocked.map(([id, why]) =>
          'Ember ' + id + ' at (' + plan.embers[id - 1].join(', ') + ') has ' +
          (why === 'both' ? 'no route either way' : reason[why]) + '.'
        ).join(' ');
      } else if (!plan.routes.length) {
        message = 'Finish the itinerary rule to unlock custom flights.';
      } else {
        message = plan.total + ' tile moves for all deliveries. Visit in order · ' +
          plan.routes.map(r => r.id).join(' → ') + '.';
      }
    }
    launch.disabled = !!plan.error || !!plan.blocked?.length || !plan.routes?.length;
    at('.ef-routes').hidden = !plan.routes?.length;
    report.textContent = message;
    showRoute();
  }

  function remember() {
    history.push(data.value);
    if (history.length > 80) history.shift();
  }

  function selectBrush(mark) {
    brush = mark;
    for (const button of brushes) {
      button.setAttribute('aria-pressed', String(button.dataset.tile === mark));
    }
  }
  for (const button of brushes) listen(button, 'click', () => selectBrush(button.dataset.tile));
  listen(board, 'click', event => {
    const rect = board.getBoundingClientRect();
    const x = Math.floor((event.clientX - rect.left) * COLS / rect.width);
    const y = Math.floor((event.clientY - rect.top) * ROWS / rect.height);
    if (x < 0 || x >= COLS || y < 0 || y >= ROWS) return;
    if (rows.length !== ROWS || rows.some(line => line.length !== COLS) ||
        rows.join('').split('D').length !== 2) {
      report.textContent = 'Before painting, fix the size and place one D using the text rows.';
      return;
    }
    const changed = rules.paint(rows, x, y, brush).join('\n');
    if (changed !== data.value) {
      remember();
      data.value = changed;
    }
    refresh();
  });
  listen(editor, 'toggle', () => { if (editor.open) pause(); });
  listen(data, 'beforeinput', remember);
  listen(data, 'input', refresh);
  listen(plot, 'change', showRoute);
  listen(leg, 'change', showRoute);
  listen(undo, 'click', () => {
    if (history.length) data.value = history.pop();
    refresh();
  });
  listen(at('.ef-restore'), 'click', () => {
    remember();
    data.value = charts[2].rows.join('\n');
    refresh();
  });
  listen(copy, 'click', async () => {
    try {
      await navigator.clipboard.writeText(data.value);
      copy.textContent = 'Copied';
    } catch {
      data.select();
      copy.textContent = 'Copy the selected rows';
    }
  });
  listen(launch, 'click', () => fly(rows.slice()));
  selectBrush(brush);
  data.value = charts[2].rows.join('\n');
  refresh();
}

// Part 5. Browser shell. All input is scoped to one cabinet. Closing the
// lab removes the listeners and cancels its animation.
const directions = [
  ['Left', '←', 1], ['Up', '↑', 4], ['Down', '↓', 8], ['Right', '→', 2],
];
const arrowKeys = new Map([
  ['arrowleft', 1], ['arrowright', 2], ['arrowup', 4], ['arrowdown', 8],
  ['a', 1], ['d', 2], ['w', 4], ['s', 8],
]);
const actionNames = {
  ready: 'Launch', fly: 'Pause', pause: 'Resume',
  clear: 'Next chart', won: 'Play again', lost: 'Try again',
};

export function createCabinet(root, rules) {
  root.innerHTML = `
    <div class="ef-game">
      <p class="ef-intro">Fly the white ferry to a gold ember. Carry it back to the cyan ring.
        Bring every ember home, one at a time.</p>
      <div class="ef-play">
        <div class="ef-row ef-top">
          <select class="ef-chart" aria-label="Choose a chart and start a fresh run"></select>
          <span class="ef-score"></span>
        </div>
        <canvas class="ef-sky" width="192" height="108" tabindex="0"
          aria-label="Ember Ferry playfield. Use the arrow keys or WASD to fly, and Space to launch or pause.">
          Flight requires canvas support.
        </canvas>
        <div class="ef-message" role="status"></div>
        <div class="ef-row ef-controls">
          <div class="ef-actions">
            <button type="button" class="ef-action">Launch</button>
            <button type="button" class="ef-step">Step</button>
            <button type="button" class="ef-reset">Reset</button>
          </div>
          <div class="ef-pad" role="group" aria-label="Steer the ferry">
            ${directions.map(([name, arrow, bit]) => `<button type="button" aria-label="${name}" data-bit="${bit}">${arrow}</button>`).join("")}
          </div>
        </div>
        <small>Hold the arrows, WASD or the direction buttons. Space launches or pauses while the playfield has focus.
          Pause and tap a direction for one tick, or use Step to coast.</small>
        <div class="ef-row ef-options">
          <label><input type="checkbox" class="ef-grid"> Grid</label>
          <label><input type="checkbox" class="ef-boxes"> Hitboxes</label>
          <label><input type="checkbox" class="ef-debug"> Flight instruments</label>
          <label><input type="checkbox" class="ef-quiet"> Fewer effects</label>
        </div>
        <div class="ef-data" hidden></div>
      </div>
      <p class="ef-tips">Avoid red drones. A hit sends you home and returns any loose cargo.
        A blue gate lets an empty ferry pass. An amber gate lets a loaded one pass.
        Solid bars block flight and broken outlines mark an opening.</p>
      <details class="ef-editor">
        <summary>Chart workshop</summary>
        <p>Choose a brush and tap a tile, or edit the eight rows directly. Use one dock and 1–16 embers.
          Leave a tile between any gate and the dock or an ember. Test flights have no patrols.</p>
        <div class="ef-paint" role="group" aria-label="Choose a tile brush">
          ${Object.entries(names).map(([symbol, name]) => `<button type="button" data-tile="${symbol}">${symbol} ${name}</button>`).join("")}
        </div>
        <div class="ef-workspace">
          <canvas class="ef-board" width="512" height="256" aria-label="Chart preview. Edit the same tiles in the chart rows."></canvas>
          <textarea class="ef-map" wrap="off" rows="8" aria-label="Chart rows" autocapitalize="off"
            spellcheck="false" autocomplete="off" maxlength="480"></textarea>
        </div>
        <p class="ef-report" role="status"></p>
        <div class="ef-routes">
          <div class="ef-row">
            <select class="ef-plot" aria-label="Preview a delivery"></select>
            <select class="ef-leg" aria-label="Preview a leg">
              <option value="out">Outward</option><option value="back">Return</option>
            </select>
          </div>
          <small class="ef-turns"></small>
        </div>
        <div class="ef-actions">
          <button type="button" class="ef-test">Test flight</button>
          <button type="button" class="ef-undo">Undo</button>
          <button type="button" class="ef-restore">Restore example</button>
          <button type="button" class="ef-copy">Copy chart</button>
        </div>
        <small>Copy your chart before leaving. This draft lasts only while the workshop page is open.</small>
      </details>
    </div>`;

  const el = selector => root.querySelector(selector);
  const scope = new AbortController();
  const listen = (target, type, callback) =>
    target.addEventListener(type, callback, { signal: scope.signal });
  const play = el('.ef-play'), canvas = el('.ef-sky');
  const action = el('.ef-action'), step = el('.ef-step'), picker = el('.ef-chart');
  const buttons = [...play.querySelectorAll('.ef-pad button')];
  const message = el('.ef-message'), score = el('.ef-score'), data = el('.ef-data');
  const ctx = canvas.getContext('2d'), sky = skyBackdrop();
  const keys = new Map(), pointers = new Map();
  const view = { grid: false, boxes: false, debug: false, quiet: matchMedia('(prefers-reduced-motion: reduce)').matches };
  let custom, g, frame, previous, carry = 0, taps = 0;
  const mask = () => [...keys.values(), ...pointers.values()].reduce((a, b) => a | b, 0);

  function updatePad() {
    const held = mask();
    for (const b of buttons) b.classList.toggle('ef-held', !!(held & Number(b.dataset.bit)));
  }

  function release() {
    keys.clear();
    pointers.clear();
    taps = 0;
    updatePad();
  }

  function repaint() {
    draw(ctx, sky, g, rules, view);
    const count = delivered(g);
    const cargo = count + '/' + g.embers.length + ' delivered';
    const location = g.held ? 'Return to the cyan ring.' : 'Find a gold ember.';
    const states = {
      ready: 'Ready to launch. ' + location,
      fly: g.shield ? 'Shield active. ' + location : location,
      pause: 'Paused. ' + location,
      lost: 'No hulls left. Try a new run.',
      won: custom && g.chart === custom ? 'Chart complete. All embers home!' : 'All embers home! Dawn has arrived.',
      clear: 'Chart complete. Keep your score and remaining hulls for the next flight.',
    };
    const status = states[g.mode] + ' ' + cargo + '.';
    if (status !== message.textContent) message.textContent = status;
    const totals = g.hulls + (g.hulls === 1 ? ' hull' : ' hulls') + ' · ' + g.score + ' points';
    if (totals !== score.textContent) score.textContent = totals;
    const actionName = actionNames[g.mode];
    if (action.textContent !== actionName) action.textContent = actionName;
    step.disabled = !['ready', 'pause'].includes(g.mode);
    data.hidden = !view.debug;
    if (view.debug) {
      data.textContent = [
        'Tick ' + g.ticks, 'Trip ' + g.trip, 'Last trip ' + (g.lastTrip ?? '—'),
        'Last input ' + g.input, 'Shield ' + g.shield,
        'Centre (' + g.x + ', ' + g.y + ')', 'Velocity (' + g.vx + ', ' + g.vy + ')',
        'Cargo ' + g.held, 'Bank ' + g.bank, 'Last event ' + g.event,
      ].join(' · ') + '\nCentre and velocity use quarter pixels and ticks.';
    }
  }

  function simulate(bits) {
    tick(g, rules, bits);
    if (g.mode !== 'fly') release();
  }

  function animate(time) {
    if (g.mode !== 'fly') return;
    const now = Math.round(time);
    const elapsed = previous === undefined ? 0 : now - previous;
    previous = now;
    const [ticks, remainder] = rules.tickBudget(carry, elapsed);
    carry = remainder;
    for (let i = 0; i < ticks && g.mode === 'fly'; i++) {
      simulate(mask() | taps);
      taps = 0;
    }
    if (ticks) repaint();
    if (g.mode === 'fly') frame = requestAnimationFrame(animate);
  }

  function setMode(mode) {
    cancelAnimationFrame(frame);
    previous = undefined;
    carry = 0;
    release();
    g.mode = mode;
    repaint();
    if (mode === 'fly') frame = requestAnimationFrame(animate);
  }

  function loadChart(number, hulls = 3, points = 0) {
    const workshop = number === 0;
    picker.value = String(number);
    g = startChart(rules, workshop ? custom : charts[number - 1],
      workshop ? 1 : number, workshop ? 1 : charts.length, hulls, points);
  }

  function reset() {
    loadChart(Number(picker.value));
    setMode(rules.controlMode(g.mode, 'reset'));
  }

  function press() {
    const mode = rules.controlMode(g.mode, 'press');
    if (g.mode === 'clear') {
      loadChart(g.number + 1, g.hulls, g.score);
    } else if (g.mode === 'lost' || g.mode === 'won') {
      loadChart(g.chart === custom ? 0 : 1);
    }
    if (mode === 'fly') canvas.focus({ preventScroll: true });
    setMode(mode);
  }

  function pause() {
    const mode = rules.controlMode(g.mode, 'blur');
    if (g.mode === 'fly') setMode(mode);
    else release();
  }

  function singleStep(bits = 0) {
    if (g.mode !== 'ready' && g.mode !== 'pause') return;
    simulate(bits);
    if (g.mode === 'fly') g.mode = 'pause';
    repaint();
  }

  // Preserve a very short tap through the next tick, even if the button
  // has already been released by the time the browser redraws the page.
  function down(map, id, bit) {
    map.set(id, bit);
    updatePad();
    if (g.mode === 'fly') taps |= bit;
    else singleStep(mask());
  }
  function up(map, id) {
    map.delete(id);
    updatePad();
  }
  listen(play, 'keydown', e => {
    if (e.altKey || e.metaKey || e.ctrlKey || e.target === picker) return;
    const bit = arrowKeys.get(e.key.toLowerCase());
    if (bit) {
      e.preventDefault();
      if (!e.repeat) down(keys, e.key.toLowerCase(), bit);
    } else if ((e.key === ' ' || e.key === 'Enter') && e.target === canvas) {
      e.preventDefault();
      if (!e.repeat) press();
    } else if (e.key === 'Escape') {
      pause();
    }
  });
  listen(play, 'keyup', e => up(keys, e.key.toLowerCase()));
  listen(play, 'focusout', e => {
    if (e.relatedTarget && !play.contains(e.relatedTarget)) pause();
  });
  listen(window, 'blur', pause);
  listen(document, 'visibilitychange', () => { if (document.hidden) pause(); });
  for (const b of buttons) {
    const bit = Number(b.dataset.bit);
    listen(b, 'pointerdown', e => {
      if (e.button !== 0) return;
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      down(pointers, e.pointerId, bit);
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      listen(b, type, e => up(pointers, e.pointerId));
    }
    listen(b, 'click', e => {
      if (e.detail) return; // Pointer presses are handled above.
      if (g.mode === 'fly') taps |= bit;
      else singleStep(bit);
    });
  }
  for (const key of Object.keys(view)) {
    const toggle = el('.ef-' + key);
    toggle.checked = view[key];
    listen(toggle, 'change', () => {
      view[key] = toggle.checked;
      repaint();
    });
  }
  charts.forEach((chart, i) => picker.add(new Option((i + 1) + ' · ' + chart.name, String(i + 1))));
  listen(action, 'click', press);
  listen(step, 'click', () => singleStep());
  listen(el('.ef-reset'), 'click', reset);
  listen(picker, 'change', reset);
  reset();
  workshop(root, rules, listen, rows => {
    if (!custom) picker.add(new Option('Workshop flight', '0'));
    custom = { name: 'Workshop', rows, rails: [] };
    picker.value = '0';
    reset();
    play.scrollIntoView({ block: 'nearest' });
    canvas.focus({ preventScroll: true });
  }, pause);

  return () => {
    scope.abort();
    cancelAnimationFrame(frame);
  };
}
