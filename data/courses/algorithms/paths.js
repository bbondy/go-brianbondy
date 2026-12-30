// Directed, unscheduled rides. Stop IDs start at 1 throughout the lab.
export const maps = [
  {
    name: 'Hillside express',
    text: `6 7 1 6
1 2 8
1 3 2
2 6 5
3 4 1
4 2 1
4 5 1
5 6 2`,
    question: 'Who leaves the frontier second, stop 2 or stop 3? Watch what happens to the 8-minute offer for stop 2 when you reach stop 4.'
  },
  {
    name: 'Tied arrivals',
    text: `4 4 1 4
1 3 1
1 2 5
2 4 1
3 4 5`,
    question: 'Both branches take six minutes. Reverse the order of the first two rows. Can either search be persuaded to switch routes?'
  },
  {
    name: 'Free shuttle loop',
    text: `5 6 1 5
1 2 2
2 3 0
3 4 0
4 2 0
2 5 4
4 5 1`,
    question: 'Can a loop of free shuttles keep the search going forever? Pause at the arrow from 4 back to 2. What would change if equal offers went into the queue?'
  },
  {
    name: 'One-way pier',
    text: `5 4 1 5
1 2 2
2 3 3
4 3 1
5 4 1`,
    question: 'Trace the two halves of the line. Would swapping start and goal help? In the original map, reverse just the arrow from 4 to 3. Can you get from 1 to 4 now?'
  }
];

export function parseMap(text) {
  if (text.length > 1000) throw Error('Use at most 1,000 characters for this small map.');
  const rows = text.trim().split(/\r?\n/);
  function numbers(line, count) {
    const tokens = rows[line - 1].trim().split(/\s+/);
    if (tokens.length !== count || tokens.some(t => !/^\d+$/.test(t))) {
      throw Error(`Line ${line} needs ${count} nonnegative integers separated by spaces.`);
    }
    return tokens.map(Number);
  }
  const [n, m, start, goal] = numbers(1, 4);
  if (n < 1 || n > 6) throw Error('Use 1 to 6 stops.');
  const limit = Math.min(9, n * (n - 1) / 2);
  if (m > limit) throw Error(`With ${n} stops, use at most ${limit} arrows.`);
  if (start < 1 || start > n || goal < 1 || goal > n) {
    throw Error(`Choose start and goal IDs from 1 to ${n}.`);
  }
  if (m !== rows.length - 1) {
    throw Error(`The header declares ${m} arrows. Found ${rows.length - 1} rows after it.`);
  }
  const edges = [];
  for (let line = 2; line <= m + 1; line++) {
    const [u, v, w] = numbers(line, 3);
    if (u < 1 || u > n || v < 1 || v > n) throw Error(`Line ${line} needs IDs from 1 to ${n}.`);
    if (u === v) throw Error(`Line ${line} joins a stop to itself. Choose two different stops.`);
    if (w > 99) throw Error(`Use 0 to 99 minutes on line ${line}.`);
    if (edges.some(e => e.u === u && e.v === v || e.u === v && e.v === u)) {
      throw Error(`Line ${line} repeats a pair. The drawing allows one arrow per pair, in either direction.`);
    }
    edges.push({ u, v, w });
  }
  return { n, start, goal, edges };
}

function journey(goal, parent) {
  const stops = [goal];
  let minutes = 0;
  for (let edge = parent[goal]; edge; edge = parent[edge.u]) {
    stops.push(edge.u);
    minutes += edge.w;
  }
  return { stops: stops.reverse(), rides: stops.length - 1, minutes };
}

const unit = (value, bfs) => `${value} ${bfs ? 'ride' : 'minute'}${value === 1 ? '' : 's'}`;

// Save one state per removal and one per edge so a student can undo either operation.
// The frontier is shown in removal order, independently of a heap's array layout.
export function search({ n, start, goal, edges }, method) {
  const bfs = method === 'bfs';
  const outgoing = Array.from({ length: n + 1 }, () => []);
  for (const edge of edges) outgoing[edge.u].push(edge);
  for (const row of outgoing) row.sort((a, b) => a.v - b.v);
  const best = Array(n + 1).fill(Infinity);
  const parent = Array(n + 1).fill(null);
  const removed = [];
  const frontier = [{ stop: start, cost: 0 }];
  const frames = [];
  best[start] = 0;

  function save(kind, message, active = null, edge = null) {
    frames.push({
      kind, message, active, edge,
      best: best.slice(), parent: parent.slice(), removed: removed.slice(),
      frontier: frontier.map(({ stop, cost }) => ({ stop, cost, stale: cost > best[stop] })),
      route: best[goal] === Infinity ? null : journey(goal, parent)
    });
  }
  save('start', `Start at stop ${start} with ${unit(0, bfs)}. Every other label is unknown.`);
  while (frontier.length) {
    const { stop: u, cost } = frontier.shift();
    if (cost > best[u]) {
      save('stale', `Skip the old offer for stop ${u}. It says ${unit(cost, false)}, but the label is already ${best[u]}. Its arrows need no second scan.`);
      continue;
    }
    removed.push(u);
    const reason = bfs
      ? 'It was first in the queue.'
      : 'No pending offer costs less. With nonnegative weights this label is now final.';
    save('take', `Take stop ${u} at ${unit(cost, bfs)}. ${reason} ${outgoing[u].length ? 'Check its outgoing arrows next.' : 'It has no outgoing arrows.'}`, u);
    for (const edge of outgoing[u]) {
      const { v, w } = edge;
      const candidate = cost + (bfs ? 1 : w);
      const before = best[v];
      const attempt = `${u} → ${v}. ${cost} + ${bfs ? 1 : w} = ${unit(candidate, bfs)}.`;
      if (candidate < before) {
        best[v] = candidate;
        parent[v] = edge;
        frontier.push({ stop: v, cost: candidate });
        if (!bfs) frontier.sort((a, b) => a.cost - b.cost || a.stop - b.stop);
        const action = before === Infinity
          ? `Record ${u} as parent of ${v}. ${bfs ? 'Join the back of the queue.' : 'Insert the new offer by cost.'}`
          : `Improve ${v} from ${before} to ${candidate} via ${u}. Its old offer stays in the frontier until removed.`;
        save('improve', `${attempt} ${action}`, u, edge);
      } else if (candidate === before) {
        const keep = v === start ? 'Keep the start parentless.' : `Keep parent ${parent[v].u} for stop ${v}.`;
        save('tie', `${attempt} Tie. ${keep} Add nothing to the frontier.`, u, edge);
      } else {
        save('skip', `${attempt} Stop ${v} already has ${unit(before, bfs)}. Keep its label and parent.`, u, edge);
      }
    }
  }
  const end = best[goal] === Infinity
    ? `Stop ${goal} is unreachable from ${start}.`
    : `The best result for stop ${goal} is ${unit(best[goal], bfs)}.`;
  save('end', `All reachable stops have been processed. ${end}`);
  return frames;
}

function formatMap({ n, start, goal, edges }, lesson) {
  const header = [n, edges.length, start];
  if (lesson !== 29) header.push(goal);
  const rows = edges.map(({ u, v, w }) => lesson === 22 ? [u, v] : [u, v, w]);
  return [header, ...rows].map(row => row.join(' ')).join('\n');
}

export function lessonCases(graph, runs) {
  const { route } = runs.bfs[runs.bfs.length - 1];
  const { best } = runs.dijkstra[runs.dijkstra.length - 1];
  return [
    {
      number: 22, title: 'Fewest rides',
      intro: 'Drop each duration. Print the ride count and the stop sequence, or just −1 if no route exists.',
      input: formatMap(graph, 22),
      output: route ? `${route.rides}\n${route.stops.join(' ')}` : '-1'
    },
    {
      number: 29, title: 'Least time',
      intro: 'Drop the goal from the header. Print the minimum minutes to every stop in ID order. Use −1 for unreachable stops.',
      input: formatMap(graph, 29),
      output: best.slice(1).map(x => x === Infinity ? -1 : x).join(' ')
    }
  ];
}

// With at most six stops there are only 5! orders after anchoring stop 1.
// Place stops on a convex ring. Interleaved endpoints indicate a crossing.
const rings = [
  [],
  [[220, 142]],
  [[70, 142], [370, 142]],
  [[38, 142], [355, 34], [355, 250]],
  [[36, 142], [220, 34], [404, 142], [220, 250]],
  [[34, 142], [185, 34], [405, 69], [405, 215], [185, 250]],
  [[34, 142], [147, 34], [293, 34], [406, 142], [293, 250], [147, 250]]
];

function distance([x, y], [a, b]) {
  return Math.hypot(x - a, y - b);
}

function pointOn(a, b, fraction) {
  return a.map((start, axis) => start + (b[axis] - start) * fraction);
}

function clearance(point, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const fraction = ((point[0] - a[0]) * dx + (point[1] - a[1]) * dy) / (dx * dx + dy * dy);
  return distance(point, pointOn(a, b, Math.max(0, Math.min(1, fraction))));
}

export function layout({ n, edges }) {
  const ring = rings[n];
  let score = Infinity;
  let nodes;
  const places = [null, 0];
  function order(stop) {
    if (stop <= n) {
      for (let index = 1; index < n; index++) {
        if (places.includes(index)) continue;
        places[stop] = index;
        order(stop + 1);
        places.pop();
      }
      return;
    }
    const positions = places.map(i => ring[i]);
    let price = 0;
    edges.forEach(({ u, v }, i) => {
      price += Math.round(distance(positions[u], positions[v]));
      const left = Math.min(places[u], places[v]);
      const right = Math.max(places[u], places[v]);
      const inside = id => left < places[id] && places[id] < right;
      for (let j = 0; j < i; j++) {
        const { u: a, v: b } = edges[j];
        if (u === a || u === b || v === a || v === b) continue;
        if (inside(a) !== inside(b)) price += 10000;
      }
    });
    if (price < score) {
      score = price;
      nodes = positions;
    }
  }
  order(2);

  // Move labels away from crossings. Short arrows have less room, so go first.
  const labels = new Map();
  const length = edge => distance(nodes[edge.u], nodes[edge.v]);
  for (const edge of edges.slice().sort((a, b) => length(a) - length(b))) {
    const a = nodes[edge.u], b = nodes[edge.v];
    const size = length(edge);
    let chosen;
    let best = -Infinity;
    for (let offset = 49; offset <= size - 60; offset += 2) {
      const point = pointOn(a, b, offset / size);
      let space = 42;
      for (const other of edges) {
        if (other === edge) continue;
        space = Math.min(space, clearance(point, nodes[other.u], nodes[other.v]));
      }
      for (const label of labels.values()) space = Math.min(space, distance(point, label) - 19);
      const rating = space - Math.abs(offset - size / 2) * .035;
      if (rating > best) {
        best = rating;
        chosen = point;
      }
    }
    labels.set(edge, chosen);
  }
  return { nodes, labels };
}

function diagram({ n, edges, start, goal }, { nodes, labels }, frame) {
  const path = frame.route?.stops ?? [];
  const lines = [];
  const weights = [];
  const stops = [];
  for (const edge of edges) {
    const { u, v, w } = edge;
    const a = nodes[u], b = nodes[v];
    const length = distance(a, b);
    const tail = pointOn(a, b, 23 / length);
    const tip = pointOn(b, a, 24 / length);
    const [x, y] = pointOn(b, a, 36 / length);
    const dx = (b[0] - a[0]) * 6 / length;
    const dy = (b[1] - a[1]) * 6 / length;
    const current = edge === frame.edge;
    const onRoute = path.includes(v) && path[path.indexOf(v) - 1] === u;
    const classes = `${current ? 'checking' : ''} ${onRoute ? 'on-route' : ''}`;
    lines.push(`<g class="${classes}">
      <path d="M ${tail} L ${x},${y}"></path>
      <polygon points="${tip} ${x - dy},${y + dx} ${x + dy},${y - dx}"></polygon>
    </g>`);
    const [lx, ly] = labels.get(edge);
    weights.push(`<g transform="translate(${lx},${ly})" class="duration ${classes}">
      <rect x="-18" y="-13" height="26" width="36" rx="7"></rect><text y="6">${w}</text>
    </g>`);
  }
  for (let id = 1; id <= n; id++) {
    const active = id === frame.active;
    const state = path.includes(id) ? 'on-route' : Number.isFinite(frame.best[id]) ? 'reached' : '';
    stops.push(`<g class="stop ${state}" transform="translate(${nodes[id]})">
      ${active ? '<circle class="ring" r="27"></circle>' : ''}
      <circle r="21"></circle><text y="7">${id}</text>
    </g>`);
  }
  const rides = edges.map(e => `${e.u} to ${e.v} in ${unit(e.w, false)}`).join('. ');
  return `<svg viewBox="0 0 440 284" role="img" aria-label="Directed network from stop ${start} to stop ${goal}. ${rides || 'No arrows.'}">
    ${lines.join('')}${weights.join('')}${stops.join('')}
  </svg>`;
}

function routeText(route) {
  if (!route) return 'Unreachable';
  return `<strong>${route.stops.join(' → ')}</strong> · ${unit(route.rides, true)} · ${unit(route.minutes, false)}`;
}

function comparison(graph, runs) {
  const first = runs.bfs[runs.bfs.length - 1].route;
  const fast = runs.dijkstra[runs.dijkstra.length - 1].route;
  let note;
  if (!fast) {
    note = 'Both searches ran out of work. Ignoring the weights still leaves no directed path. Check the arrows at the boundary of the reached stops.';
  } else if (!first.rides) {
    note = 'You started at the goal. Staying put uses zero rides and zero minutes. The searches continue to label other stops.';
  } else if (first.minutes > fast.minutes) {
    const saving = unit(first.minutes - fast.minutes, false);
    const extra = fast.rides - first.rides;
    note = extra ? `Spend ${unit(extra, true)} more to save ${saving}.`
      : `Save ${saving} with the same number of rides. BFS broke a tie by stop sequence.`;
  } else if (first.stops.join() !== fast.stops.join()) {
    note = 'Same minimum time, different paths. BFS minimizes rides and breaks ties by stop sequence. Dijkstra keeps the first parent that achieved the best time.';
  } else {
    note = 'This path wins on both counts. Can you change the durations so another path gets there sooner?';
  }
  function card(title, route) {
    const costs = route?.stops.slice(1).map((v, i) =>
      graph.edges.find(e => e.u === route.stops[i] && e.v === v).w);
    const sum = costs?.length > 1 ? `<div class="small">${costs.join(' + ')} = ${unit(route.minutes, false)}</div>` : '';
    return `<div><span class="eyebrow">${title}</span><div>${routeText(route)}</div>${sum}</div>`;
  }
  return `<div class="path-pair">${card('FIFO · fewest rides', first)}${card('Dijkstra · least time', fast)}</div><p>${note}</p>`;
}

function lessonMarkup(graph, runs) {
  return lessonCases(graph, runs).map(({ number, title, intro, input, output }) => `
    <div><a class="link" href="#${number}">Lesson ${number} · ${title}</a>
      <p class="small">${intro}</p>
      <pre tabindex="0" aria-label="Lesson ${number} input">${input}</pre>
      <details><summary>Expected output</summary>
        <pre tabindex="0" aria-label="Lesson ${number} output">${output}</pre>
      </details>
    </div>`).join('');
}

export function mountPaths(root) {
  root.innerHTML = `
    <section class="pathfinder">
      <h2>Would you change buses to save time?</h2>
      <p>Every arrow is a one-way ride you can take immediately. It costs one hop and the minutes printed on it. Try the same map with two different queues.</p>
      <div class="path-settings">
        <label>Map<select name="path-map">
          ${maps.map(({ name }, i) => `<option value="${i}">${name}</option>`).join('')}
          <option value="custom" disabled hidden>Edited map</option>
        </select></label>
        <label>Start<select name="path-from"></select></label>
        <label>Goal<select name="path-to"></select></label>
        <button data-swap>Swap stops</button>
      </div>
      <div data-draft role="status" class="small"></div>
      <details class="path-editor">
        <summary>Edit map and minutes</summary>
        <p id="path-format">Write the stop count, arrow count, start and goal on the first line. Give each arrow its own line with origin, destination and minutes. Separate numbers with spaces.</p>
        <p class="small" id="path-limits">For this drawing, use 1–6 stops numbered from 1, up to 9 arrows and 0–99 minutes per ride. Choose at most one arrow between any two different stops, in either direction. The lesson checkers also accept loops, parallel edges and larger maps.</p>
        <form>
          <label>Map text<textarea name="path-text" rows="9" spellcheck="false" aria-describedby="path-format path-limits path-error"></textarea></label>
          <div id="path-error" role="alert"></div>
          <div class="actions">
            <button class="btn" type="submit">Apply map</button>
            <button type="button" data-discard>Undo draft</button>
          </div>
        </form>
      </details>
      <p class="small" data-question></p>
      <div class="sheet path-board">
        <div role="group" aria-label="Optimization goal" class="path-switch">
          <button data-method="bfs">Fewest rides · BFS</button>
          <button data-method="dijkstra">Least time · Dijkstra</button>
        </div>
        <p class="small" data-rule></p>
        <div class="path-actions">
          <button data-first>Reset</button><button data-back>Back</button>
          <button data-step class="btn">Next step</button>
          <button data-take>Next stop</button><button data-last>Finish</button>
        </div>
        <div class="path-position">
          <span class="small" data-index></span>
          <input type="range" name="path-step" aria-label="Search step" min="0" step="1">
        </div>
        <div class="path-event" role="status" aria-live="polite" aria-atomic="true"></div>
        <div class="path-live">
          <div>
            <div class="path-map"></div>
            <div class="path-key small"><span>Current stop</span><span>Arrow checked</span><span>Goal path</span></div>
          </div>
          <div class="path-state">
            <h3>Frontier</h3>
            <div class="small" data-frontier-note></div>
            <div data-frontier></div>
            <div class="small" data-order></div>
            <div data-labels></div>
          </div>
        </div>
        <div class="path-goal"></div>
        <details>
          <summary>How to read this search</summary>
          <p>All labels start at infinity (∞) except the start. Each entry in the frontier promises a way to reach one stop. Take the first entry, then inspect its outgoing arrows one by one. Even when the frontier is empty, finish checking the current stop. An arrow can add a new entry, change a label and set the parent used to retrace the route.</p>
          <p>Breadth-first search (BFS) visits layers of equal ride count. Sorting neighbors by stop number and using a first-in, first-out (FIFO) queue breaks ties by the first different stop ID in the route. Each stop joins the queue once.</p>
          <p>Dijkstra orders offers by total minutes, then stop ID. A better offer can jump ahead of an earlier one. An old offer still in the queue gets marked “old” and is skipped when it comes out. Equal costs keep the existing parent, even on a free loop. The frontier here shows removal order. A heap only needs to keep the next minimum at its root.</p>
          <p>Next step performs one removal or one arrow check. Next stop runs through to the next valid removal, or the end. Both searches explore all reachable stops. Switch between BFS and Dijkstra to keep a separate step for each search. Reset rewinds just the selected search. Use the arrow keys on the slider for fine control.</p>
        </details>
      </div>
      <details class="fold">
        <summary>Compare both final routes</summary>
        <div data-compare></div>
      </details>
      <details class="fold">
        <summary>Try this map with your lesson programs</summary>
        <p>Save one input below as <code>map.txt</code>. Run your program with <code>python3 solution.py &lt; map.txt</code> or <code>./solution &lt; map.txt</code>. Check the exact output after making your prediction. The inputs update when you apply a map or change the endpoints.</p>
        <div class="path-pair" data-handoff></div>
      </details>
      <p>Use <a class="link" href="#22">lesson 22</a> for BFS and <a class="link" href="#29">lesson 29</a> for Dijkstra. The optional workshop in <code>paths/README.md</code> in the project kit uses these maps. See the <a class="link" href="#guide">project guide</a> for experiments.</p>
    </section>`;

  const get = selector => root.querySelector(selector);
  const preset = get('[name="path-map"]');
  const from = get('[name="path-from"]');
  const to = get('[name="path-to"]');
  const draft = get('[name="path-text"]');
  const slider = get('[name="path-step"]');
  const error = get('#path-error');
  const methods = root.querySelectorAll('[data-method]');
  let graph, drawing, runs, cursor;
  let method = 'bfs';

  function render(index = cursor[method]) {
    const bfs = method === 'bfs';
    const frames = runs[method];
    const last = frames.length - 1;
    cursor[method] = index;
    const frame = frames[index];
    for (const button of methods) button.setAttribute('aria-pressed', button.dataset.method === method);
    get('[data-rule]').textContent = bfs
      ? 'First in, first out. Each ride adds 1. Check neighbors in increasing ID order.'
      : 'Take the least minutes first, then the lowest stop ID. Equal offers keep the first parent.';
    // Avoid dropping keyboard focus when a step button reaches its limit.
    const focused = root.querySelector('.path-actions button:focus');
    get('[data-first]').disabled = get('[data-back]').disabled = index === 0;
    get('[data-last]').disabled = get('[data-step]').disabled = get('[data-take]').disabled = index === last;
    const progress = `Step ${index} of ${last}`;
    get('[data-index]').textContent = progress;
    slider.max = last;
    slider.value = index;
    slider.setAttribute('aria-valuetext', progress);
    if (focused?.disabled) slider.focus();
    get('.path-event').textContent = frame.message;
    get('.path-map').innerHTML = diagram(graph, drawing, frame);
    get('[data-frontier-note]').textContent = `Next at left · stop / ${bfs ? 'rides' : 'minutes'}`;
    get('[data-frontier]').innerHTML = frame.frontier.map(({ stop, cost, stale }) => `
      <span class="${stale ? 'stale' : ''}"><b>${stop}</b> / ${cost}${stale ? ' old' : ''}</span>`).join('') || 'Empty';
    get('[data-order]').textContent = `Taken in order · ${frame.removed.join(' → ') || 'none yet'}`;
    const labels = frame.best.slice(1).map((cost, i) => {
      const stop = i + 1;
      const state = stop === frame.active ? 'current' : stop === frame.edge?.v ? 'checked' : '';
      return `<tr class="${state}"><th scope="row">${stop}</th>
        <td>${cost === Infinity ? '∞' : cost}</td><td>${frame.parent[stop]?.u ?? '—'}</td></tr>`;
    });
    get('[data-labels]').innerHTML = `<table aria-label="Best labels so far">
      <thead><tr><th>Stop</th><th>${bfs ? 'Rides' : 'Minutes'}</th><th>Parent</th></tr></thead>
      <tbody>${labels.join('')}</tbody></table>`;
    const known = bfs || frame.removed.includes(graph.goal) || graph.goal === graph.start;
    const title = (frame.route && known) || index === last ? 'Final' : 'So far';
    get('.path-goal').innerHTML = `<div class="eyebrow">${title} · stop ${graph.start} to ${graph.goal}</div>
      ${frame.route || index === last ? routeText(frame.route) : 'No route discovered yet'}`;
  }

  function load(next, example) {
    graph = next;
    drawing = layout(graph);
    runs = { bfs: search(graph, 'bfs'), dijkstra: search(graph, 'dijkstra') };
    cursor = { bfs: 0, dijkstra: 0 };
    const options = Array.from({ length: graph.n }, (_, i) => `<option>${i + 1}</option>`).join('');
    from.innerHTML = to.innerHTML = options;
    from.value = graph.start;
    to.value = graph.goal;
    preset.value = example ?? 'custom';
    get('[data-question]').textContent = maps[example]?.question ??
      'Predict which stop each search will take second. What change to one duration would keep the ride counts intact but alter the order in Dijkstra?';
    get('[data-compare]').innerHTML = comparison(graph, runs);
    get('[data-handoff]').innerHTML = lessonMarkup(graph, runs);
    draft.value = formatMap(graph);
    draft.oninput();
    render();
  }

  // Keep edits separate from the map in play. A malformed draft never resets a run.
  draft.oninput = () => {
    const editing = draft.value.trim() !== formatMap(graph);
    preset.disabled = from.disabled = to.disabled = get('[data-swap]').disabled = editing;
    const prompt = editing ? 'Apply or undo your draft in Edit map and minutes before changing maps or endpoints.' : '';
    const notice = get('[data-draft]');
    if (notice.textContent !== prompt) notice.textContent = prompt;
    error.textContent = '';
    draft.removeAttribute('aria-invalid');
  };
  get('[data-discard]').onclick = () => {
    draft.value = formatMap(graph);
    draft.oninput();
  };
  get('form').onsubmit = event => {
    event.preventDefault();
    let next;
    try {
      next = parseMap(draft.value);
    } catch (problem) {
      error.textContent = problem.message;
      draft.setAttribute('aria-invalid', 'true');
      draft.focus();
      return;
    }
    load(next);
    get('.path-editor').open = false;
    get('.path-editor summary').focus();
  };
  preset.onchange = () => load(parseMap(maps[preset.value].text), preset.value);
  from.onchange = to.onchange = () => load({ ...graph, start: +from.value, goal: +to.value });
  get('[data-swap]').onclick = () => load({ ...graph, start: graph.goal, goal: graph.start });
  for (const button of methods) {
    button.onclick = () => {
      method = button.dataset.method;
      render();
    };
  }
  slider.oninput = () => render(+slider.value);
  get('[data-first]').onclick = () => render(0);
  get('[data-back]').onclick = () => render(cursor[method] - 1);
  get('[data-step]').onclick = () => render(cursor[method] + 1);
  get('[data-last]').onclick = () => render(runs[method].length - 1);
  get('[data-take]').onclick = () => {
    const next = runs[method].findIndex((frame, i) => i > cursor[method] && frame.kind === 'take');
    render(next === -1 ? runs[method].length - 1 : next);
  };
  load(parseMap(maps[0].text), 0);
}
