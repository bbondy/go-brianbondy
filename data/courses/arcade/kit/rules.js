// Edit the numbered functions in this file. Leave the export list intact.

// 01 · Give the ferry an address
function cellCenter(column, row, size) {
  return [0, 0];
}

// 02 · Turn text into a harbour
function markers(rows) {
  return [];
}

// 03 · Give a chain of rocks one outline
function rockMask(rows, x, y) {
  return 0;
}

// 04 · Paint a sprite in horizontal strips
function spriteRuns(line) {
  return [];
}

// 05 · Keep paint off the instruments
function clipRect(x, y, w, h, W, H) {
  return [x, y, w, h];
}

// 06 · Make an ember breathe
function pulseFrame(tick, hold, count) {
  return 0;
}

// 07 · Turn screen time into simulation ticks
function tickBudget(carry, elapsed) {
  return [0, carry];
}

// 08 · Read a held direction
function steer(mask) {
  return [0, 0];
}

// 09 · Tune acceleration and braking
function thrust(velocity, direction, limit) {
  return direction;
}

// 10 · Snap artwork to a pixel grid
function project(qx, qy) {
  return [Math.floor(qx / 4), Math.floor(qy / 4)];
}

// 11 · Stop at the skyline
function advance(centre, velocity, half, span) {
  return [centre + velocity, velocity];
}

// 12 · Use one switch for launch and pause
function controlMode(mode, action) {
  if (action !== "press") return "ready";
  return mode === "fly" ? "pause" : "fly";
}

// 13 · Choose a fair hitbox
function overlaps(a, b) {
  return false;
}

// 14 · Switch a gate with the cargo
function blockers(objects, loaded) {
  return [];
}

// 15 · Reduce a corridor to intervals
function wallSpans(tiles, axis, other, half) {
  return [];
}

// 16 · Stop at the first wall
function sweep(start, target, half, walls) {
  return [target, false];
}

// 17 · Catch one ember at a time
function nearest(x, y, radius, targets) {
  return 0;
}

// 18 · Bank a delivery exactly once
function transfer(held, bank, event, candidate) {
  return [held, bank];
}

// 19 · Bounce a patrol off invisible rails
function patrol(low, high, speed, offset, tick) {
  return low;
}

// 20 · Resolve simultaneous contacts
function contact(shield, touchingDrone, held, atDock, candidate) {
  return held && atDock ? "drop" : candidate ? "take" : "none";
}

// 21 · Give a crash a fair recovery
function hullStep(hulls, shield, event) {
  return [hulls, shield];
}

// 22 · Reward a clean trip
function deliveryScore(score, tripTicks, hulls, last) {
  return score + 1;
}

// 23 · Know when the night is over
function flightResult(hulls, bank, count, chart, charts) {
  // Stop the preview at zero hulls while you work on lessons 21 and 22.
  return hulls > 0 ? "fly" : "lost";
}

// 24 · Fit a growing score into small instruments
function digits(value, width) {
  return String(value);
}

// 25 · Build a map pencil with one dock
function paint(rows, x, y, mark) {
  return rows.slice();
}

// 26 · Reject a broken chart before launch
function inspectChart(rows) {
  return "ok";
}

// 27 · Flood the harbour with distances
function distanceField(rows, x, y, loaded) {
  return rows.map(row => Array(row.length).fill(-1));
}

// 28 · Trace a route down a distance field
function traceRoute(field, x, y) {
  return [];
}

// 29 · Turn breadcrumbs into flight instructions
function turns(path) {
  return path.slice();
}

// 30 · Plan every delivery on a chart you designed
function itinerary(embers, empty, loaded) {
  return [[], [], 0];
}

export const rules = {
  cellCenter,
  markers,
  rockMask,
  spriteRuns,
  clipRect,
  pulseFrame,
  tickBudget,
  steer,
  thrust,
  project,
  advance,
  controlMode,
  overlaps,
  blockers,
  wallSpans,
  sweep,
  nearest,
  transfer,
  patrol,
  contact,
  hullStep,
  deliveryScore,
  flightResult,
  digits,
  paint,
  inspectChart,
  distanceField,
  traceRoute,
  turns,
  itinerary,
};
