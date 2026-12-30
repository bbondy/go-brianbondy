// Numeric timetable inputs only. Each scan frame records the values after one ride.
const examples = [
  {
    name: 'Morning express',
    stops: 5,
    to: 5,
    ready: 485,
    deadline: 527,
    rows: `1 2 485 510
1 2 495 505
2 3 505 512
3 4 512 520
2 4 510 530
1 4 490 535
4 5 520 527
4 5 540 550`,
    experiment: 'Close trip 2. Can you still reach stop 5 by minute 527? Try the deadline search.',
  },
  {
    name: 'Four ways to the harbor',
    stops: 6,
    to: 6,
    ready: 480,
    deadline: 540,
    rows: `1 6 480 540
1 2 480 496
2 6 497 526
1 3 482 490
3 4 492 503
4 6 505 518
1 5 480 484
5 3 484 487
3 2 488 494
2 6 494 513
2 6 498 531`,
    experiment: 'Open Compare journeys in PLAN mode. Allow one minute to change rides. Which two transfers rule out the fastest path?',
  },
  {
    name: 'Lesson 37 · A missed ride',
    stops: 5,
    to: 4,
    ready: 2,
    deadline: 14,
    rows: `2 3 6 9
1 2 2 12
1 2 4 6
3 4 8 10
3 4 9 14
4 1 15 17`,
    experiment: 'Edit trip 3 to arrive a minute later. Will the ride leaving stop 2 at minute 6 still work?',
  },
  {
    name: 'Overnight tie',
    stops: 4,
    to: 4,
    ready: 1430,
    deadline: 1450,
    rows: `2 4 1443 1450
1 2 1431 1443
1 3 1435 1444
3 4 1444 1450
1 4 1439 1460
2 4 1442 1449`,
    experiment: 'Two journeys arrive at minute 1450. Why do PLAN and BY choose different trips?',
  },
  {
    name: 'Lesson 40 · Disruptions',
    stops: 4,
    to: 4,
    ready: 4,
    deadline: 18,
    rows: `1 2 5 10
2 4 10 15
1 3 7 12
3 4 12 18
1 4 4 30`,
    experiment: 'Close trip 2 and then trip 4. The direct ride leaves first. When does it finally win?',
  },
];

function parseNetwork(n, raw) {
  if (!Number.isInteger(n) || n < 1 || n > 8) throw new Error('Choose 1 to 8 stops.');
  const rows = raw.trim() ? raw.trim().split(/\r?\n/) : [];
  if (rows.length > 24) throw new Error('Use at most 24 trips in this visualizer.');
  const rides = rows.map((row, index) => {
    const id = index + 1;
    const fields = row.trim().split(/\s+/);
    if (fields.length !== 4 || fields.some((s) => !/^\d+$/.test(s))) {
      throw new Error(`Row ${id} needs four nonnegative integers.`);
    }
    const [u, v, depart, arrive] = fields.map(Number);
    if (u < 1 || u > n || v < 1 || v > n) {
      throw new Error(`Row ${id} must use stops 1 through ${n}.`);
    }
    if (depart >= arrive || arrive > 1e9) {
      throw new Error(`Row ${id} needs departure < arrival ≤ 1000000000.`);
    }
    return { id, u, v, depart, arrive };
  });
  rides.sort((a, b) => a.depart - b.depart || a.id - b.id);
  return { n, rides };
}

// One layer per exact ride count. The next layer reads only the previous one.
function choices({ n, rides }, { from, to, time }, closed, change) {
  const start = { value: time, path: [] };
  if (from === to) return [start];
  const options = [];
  let layer = new Map([[from, start]]);
  for (let k = 1; k < n && layer.size; ++k) {
    const next = new Map();
    for (const ride of rides) {
      const previous = layer.get(ride.u);
      if (!previous || closed.has(ride.id)) continue;
      if (previous.value + (k > 1 ? change : 0) > ride.depart) continue;
      const old = next.get(ride.v);
      if (old && (old.value < ride.arrive ||
          (old.value === ride.arrive && old.path.at(-1).id < ride.id))) continue;
      next.set(ride.v, { value: ride.arrive, path: [...previous.path, ride] });
    }
    layer = next;
    const journey = layer.get(to);
    if (journey && (!options.length || journey.value < options.at(-1).value)) options.push(journey);
  }
  return options;
}

function trace({ n, rides }, { from, to, time, backward }, closed) {
  const labels = Array(n + 1).fill(null);
  const link = Array(n + 1).fill(null);
  const root = backward ? to : from;
  const goal = backward ? from : to;
  const ordered = backward ? [...rides].reverse() : rides;
  labels[root] = time;

  function frame(ride, status, explanation) {
    const path = [];
    if (labels[goal] !== null) {
      for (let v = goal; v !== root; v = backward ? link[v].v : link[v].u) {
        path.push(link[v]);
      }
      if (!backward) path.reverse();
    }
    return { ride, status, explanation, labels: labels.slice(1), value: labels[goal], path };
  }

  const frames = [frame(null, 'Start', backward
    ? `Set stop ${to} to the deadline ${time}. Scan from the latest departure back to the earliest.`
    : `Start at stop ${from} at minute ${time}. Scan from the earliest departure to the latest.`)];
  for (const ride of ordered) {
    const { id, u, v, depart, arrive } = ride;
    const need = backward ? v : u;
    const update = backward ? u : v;
    const candidate = backward ? depart : arrive;
    const prior = labels[update];
    const threshold = labels[need];
    if (closed.has(id)) {
      frames.push(frame(ride, 'Closed', 'Service is suspended. No labels change.'));
    } else if (threshold === null) {
      frames.push(frame(ride, 'Unknown stop', backward
        ? `No known onward journey from stop ${v} reaches the deadline yet.`
        : `No known journey reaches stop ${u} before this departure.`));
    } else if (backward ? arrive > threshold : depart < threshold) {
      frames.push(frame(ride, 'Missed', backward
        ? `Arrival ${arrive} is too late. Stop ${v} requires arrival by ${threshold}.`
        : `The ride leaves at ${depart}. You can reach stop ${u} only at ${threshold}.`));
    } else if (prior !== null && (backward ? candidate <= prior : candidate >= prior)) {
      frames.push(frame(ride, 'Keep label', candidate === prior
        ? `Both options give minute ${prior} at stop ${update}. A tie keeps the first offer.`
        : `Minute ${candidate} does not improve the current ${backward ? 'latest start' : 'earliest arrival'} of ${prior} at stop ${update}.`));
    } else {
      labels[update] = candidate;
      link[update] = ride;
      const feasible = backward
        ? `Arrival ${arrive} meets the cutoff ${threshold} at stop ${v}.`
        : `You can board at ${depart} after reaching stop ${u} at ${threshold}.`;
      frames.push(frame(ride, 'Update', `${feasible} Stop ${update} changes from ${prior ?? 'unknown'} to ${candidate}.`));
    }
  }
  return frames;
}

// Clock times in the lessons are continuous minutes, including the next day.
function clock(time) {
  const day = Math.floor(time / 1440);
  const pad = (x) => String(x).padStart(2, '0');
  return (day ? `+${day}d ` : '') + pad(Math.floor(time / 60) % 24) + ':' + pad(time % 60);
}

// Time increases to the right. The same timetable stays in place when stepping.
function plot({ n, rides }, { from, to, time, backward }, frame, closed) {
  const times = [time, ...rides.flatMap((ride) => [ride.depart, ride.arrive])];
  const first = Math.min(...times);
  const last = Math.max(first + 1, ...times);
  const x = (t) => 80 + (t - first) * 540 / (last - first);
  const y = (stop) => 45 + (stop - 1) * 53;
  const height = y(n) + 28;
  const svg = [
    `<svg viewBox="0 0 744 ${height}" role="img" aria-label="Timetable from minute ${first} to ${last}. Stop labels are listed below.">`,
    `<text x="12" y="16">Stop</text><text x="80" y="16">${first}</text>`,
    `<text x="620" y="16" text-anchor="end">${last}</text>`,
    `<text x="732" y="16" text-anchor="end">${backward ? 'Latest' : 'Earliest'}</text>`,
  ];
  if (last - first > 1) {
    const middle = Math.floor((first + last) / 2);
    svg.push(`<text x="${x(middle)}" y="16" text-anchor="middle">${middle}</text>`);
  }
  for (let stop = 1; stop <= n; stop++) {
    svg.push(`<path class="rail" d="M80 ${y(stop)} H620"/>`,
      `<text x="12" y="${y(stop) + 5}">${stop}${stop === from ? ' · A' : ''}${stop === to ? ' · B' : ''}</text>`,
      `<text x="732" y="${y(stop) + 5}" text-anchor="end">${frame.labels[stop - 1] ?? '—'}</text>`);
  }
  const selected = new Set(frame.path);
  for (const ride of rides) {
    if (closed.has(ride.id) || ride === frame.ride || selected.has(ride)) continue;
    svg.push(line(ride, 'scheduled'));
  }
  function line(ride, kind) {
    const { id, u, v, depart, arrive } = ride;
    return `<g class="${kind}"><title>Trip ${id} from ${u} to ${v} at ${depart}–${arrive}</title>
      <path d="M${x(depart)} ${y(u)} L${x(arrive)} ${y(v)}"/>
      <circle cx="${x(arrive)}" cy="${y(v)}" r="4"/></g>`;
  }
  let previous = backward ? frame.value : time;
  for (const ride of frame.path) {
    svg.push(`<path class="waiting" d="M${x(previous)} ${y(ride.u)} H${x(ride.depart)}"/>`);
    svg.push(line(ride, 'journey'));
    previous = ride.arrive;
  }
  if (frame.ride && !closed.has(frame.ride.id)) svg.push(line(frame.ride, 'examined'));
  const focus = backward ? to : from;
  svg.push(`<circle class="origin" cx="${x(time)}" cy="${y(focus)}" r="6"/></svg>`);
  return svg.join('');
}

export function mount(root) {
  root.innerHTML = `
    <div class="path-switch" role="group" aria-label="Route tracer activities">
      <button type="button" data-timetable aria-pressed="true">Timetable · Departures</button>
      <button type="button" data-pathfinder aria-pressed="false">Pathfinder · Hops vs minutes</button>
    </div>
    <div data-schedule></div><div data-paths hidden></div>`;
  const timetable = root.querySelector('[data-timetable]');
  const pathfinder = root.querySelector('[data-pathfinder]');
  const schedule = root.querySelector('[data-schedule]');
  const paths = root.querySelector('[data-paths]');
  mountTimetable(schedule);
  let loading = false;
  let ready = false;
  function switchTo(showPaths) {
    timetable.setAttribute('aria-pressed', !showPaths);
    pathfinder.setAttribute('aria-pressed', showPaths);
    schedule.hidden = showPaths;
    paths.hidden = !showPaths;
  }
  timetable.onclick = () => switchTo(false);
  pathfinder.onclick = async () => {
    switchTo(true);
    if (ready || loading) return;
    loading = true;
    paths.innerHTML = '<p role="status">Loading Pathfinder…</p>';
    try {
      const { mountPaths } = await import('./paths.js');
      mountPaths(paths);
      ready = true;
    } catch (error) {
      console.error(error);
      paths.innerHTML = '<p role="alert">Could not load Pathfinder. Reload the page to try again.</p>';
    } finally {
      loading = false;
    }
  };
}

function mountTimetable(root) {
  root.innerHTML = `
    <p>Follow one scheduled ride at a time. Watch how an express overtakes a local, then close a trip to see which transfers disappear. Use <a class="link" href="#37">lesson 37</a> for the forward scan and <a class="link" href="#38">lesson 38</a> for the backward scan.</p>
    <section class="route-tool">
      <div class="route-settings">
        <label>Timetable<select name="example">
          ${examples.map((ex, i) => `<option value="${i}">${ex.name}</option>`).join('')}
          <option value="custom" hidden>Edited timetable</option>
        </select></label>
        <label>Search<select name="mode"><option value="plan">PLAN · Leave at</option><option value="by">BY · Arrive by</option></select></label>
        <label>From A<select name="from"></select></label>
        <label>To B<select name="to"></select></label>
        <label><span data-time>Ready minute</span><input type="number" name="time" min="0" max="1000000000" required></label>
      </div>
      <p role="alert" data-error></p>
      <div class="sheet route-graph">
        <div class="row"><strong data-progress></strong>
          <div class="route-controls">
            <button data-start>Start</button><button data-prev>Back</button>
            <button class="btn" data-next>Next trip</button><button data-end>Finish</button>
          </div>
        </div>
        <input name="step" type="range" aria-label="Trips inspected" min="0" step="1">
        <div class="route-decision" role="status" aria-live="polite" aria-atomic="true"></div>
        <div class="route-map" tabindex="0" aria-label="Timetable chart"></div>
        <p class="route-legend"><span>Scheduled</span><span>Current trip</span><span>Journey</span><span>Waiting</span></p>
        <p class="small">Minutes run left to right. Each trip ends at a dot. The ring marks your ready time or deadline.</p>
        <div class="route-labels" aria-label="Stop times"></div>
        <div class="route-summary"></div>
      </div>
      <details class="fold" data-choices>
        <summary>Compare journeys · arrival time and transfers</summary>
        <p>Would you take another bus to arrive five minutes sooner? These are the choices after all open trips have been inspected. A journey earns a row only when it beats every option with fewer rides.</p>
        <label>Minutes needed to change rides
          <select name="change">
            ${[0, 1, 2, 3, 5, 10, 15, 30].map(n => `<option>${n}</option>`).join('')}
          </select>
        </label>
        <p class="small">The first boarding needs no extra time. This setting affects only this comparison. The scan above always allows immediate transfers.</p>
        <p class="small">When arrival and ride count tie, this table favors the smaller final trip ID. PLAN keeps the first equal arrival it found in departure order. The two panels can show different trips even with zero transfer time.</p>
        <div data-results role="status"></div>
        <details><summary>Try the route choices project</summary>
          <p>Open <code>CHOICES.md</code> in the project kit. Use this input with its starter. The first line lists stops, open trips, start, goal, ready minute and transfer time. Each ride begins with its original trip ID.</p>
          <pre data-choice-input tabindex="0"></pre>
          <p>Expected output</p><pre data-choice-output tabindex="0"></pre>
        </details>
      </details>
      <h2>Experiment with service</h2>
      <p data-experiment></p>
      <details class="fold">
        <summary>Edit timetable</summary>
        <form>
          <label for="trace-count">Number of stops (1–8)</label>
          <input id="trace-count" name="count" type="number" min="1" max="8" required>
          <label for="trace-rows">One ride per line, up to 24. Enter origin, destination, departure and arrival in minutes.</label>
          <textarea id="trace-rows" name="rows" rows="8" spellcheck="false" maxlength="4000"></textarea>
          <p class="small">Omit the lesson header. Rows are numbered from 1 before sorting. Applying edits reopens all trips and returns to the start.</p>
          <p role="alert" data-edit-error></p>
          <div class="actions"><button class="btn" type="submit">Apply timetable</button>
            <button type="button" data-cancel>Discard edits</button></div>
        </form>
      </details>
      <div class="row"><h3>Scan order</h3><button data-open>Reopen all trips</button></div>
      <p class="small">Choose a trip number to inspect that step. Use the service buttons to close or restore a trip and recompute the trace.</p>
      <div class="table"><table>
        <thead><tr><th>Trip</th><th>Stops</th><th>Minutes</th><th>Decision</th><th>Service</th></tr></thead>
        <tbody data-scan></tbody>
      </table></div>
      <details class="fold">
        <summary>Try this query in your own planner</summary>
        <p>Copy this complete <a class="link" href="#40">lesson 40</a> input into a text file. It includes your trip closures. Run your planner and compare its line of output after the last step.</p>
        <pre data-input tabindex="0"></pre>
      </details>
    </section>`;

  const get = (selector) => root.querySelector(selector);
  const field = (name) => get(`[name="${name}"]`);
  const closed = new Set();
  const mode = field('mode');
  const from = field('from');
  const to = field('to');
  const time = field('time');
  const range = field('step');
  const body = get('[data-scan]');
  const editor = get('form');
  const details = editor.closest('details');
  let minutes;
  let network;
  let records;
  let frames;
  let query;
  let step;

  function show(index) {
    step = Math.max(0, Math.min(index, frames.length - 1));
    const frame = frames[step];
    const complete = step === frames.length - 1;
    const { backward } = query;
    const { ride, value, path } = frame;
    get('[data-progress]').textContent = `Step ${step} of ${frames.length - 1}`;
    range.value = step;
    get('[data-start]').disabled = get('[data-prev]').disabled = !step;
    get('[data-end]').disabled = get('[data-next]').disabled = complete;
    get('[data-open]').disabled = !closed.size;
    const heading = ride
      ? `Trip ${ride.id} · ${ride.u} → ${ride.v} · ${ride.depart}–${ride.arrive} · ${frame.status}`
      : frame.status;
    get('.route-decision').innerHTML = `<strong>${heading}</strong><p>${frame.explanation}</p>`;
    get('.route-map').innerHTML = plot(network, query, frame, closed);
    get('.route-labels').innerHTML = frame.labels.map((label, i) => {
      const changed = step && frames[step - 1].labels[i] !== label;
      return `<div class="${changed ? 'updated' : ''}">Stop ${i + 1}<strong>${label ?? '—'}</strong></div>`;
    }).join('');
    const result = value === null ? 'No journey' :
      `${backward ? 'Leave at' : 'Arrive at'} minute ${value} (${clock(value)})`;
    const printed = value === null ? -1 : backward ? value :
      [value, path.length, ...path.map((r) => r.id)].join(' ');
    const legs = path.length ? path.map((r) =>
      `<li>Trip ${r.id} · Stop ${r.u} at ${clock(r.depart)} → stop ${r.v} at ${clock(r.arrive)}</li>`).join('') : '';
    get('.route-summary').innerHTML = `
      <span class="eyebrow">${complete ? 'Final result' : 'Best so far'}</span>
      <h3>${result}</h3>
      ${legs ? `<ol>${legs}</ol>` : ''}
      ${complete ? `<p>Planner output <code>${printed}</code></p>` : ''}`;
    Array.from(body.rows).forEach((row, i) => {
      const scan = frames[i + 1];
      const suspended = closed.has(scan.ride.id);
      row.toggleAttribute('data-current', step === i + 1);
      row.cells[3].textContent = i < step ? scan.status : suspended ? 'Closed' : 'Pending';
      const toggle = row.cells[4].firstElementChild;
      toggle.textContent = suspended ? 'Restore' : 'Close';
      toggle.setAttribute('aria-label', `${toggle.textContent} trip ${scan.ride.id}`);
    });
  }

  function compareJourneys() {
    get('[data-choices]').hidden = query.backward;
    if (query.backward) return;
    const change = +field('change').value;
    const routes = choices(network, query, closed, change);
    const rows = routes.map(({ value, path }, i) => `<tr>
      <td>${path.length}</td><td>${clock(value)} · ${value}</td>
      <td>${path.map(r => r.id).join(' → ') || 'Stay here'}</td>
      <td>${i ? (routes[i - 1].value - value) + ' min' : '—'}</td>
    </tr>`).join('');
    get('[data-results]').innerHTML = !rows ? '<p>No feasible journey with this transfer time.</p>' :
      `<div class="table"><table><thead><tr><th>Rides</th><th>Arrival</th>
       <th>Trip IDs</th><th>Saved vs. previous</th></tr></thead><tbody>${rows}</tbody></table></div>`;
    const open = network.rides.filter(r => !closed.has(r.id)).sort((a, b) => a.id - b.id);
    get('[data-choice-input]').textContent = [
      [network.n, open.length, query.from, query.to, query.time, change].join(' '),
      ...open.map(r => [r.id, r.u, r.v, r.depart, r.arrive].join(' ')),
    ].join('\n');
    get('[data-choice-output]').textContent = [routes.length, ...routes.map(({ value, path }) =>
      [path.length, value, ...path.map(r => r.id)].join(' '))].join('\n');
  }

  function refresh(index, rebuild = false) {
    if (!time.checkValidity()) {
      get('[data-error]').textContent = 'Use a whole minute between 0 and 1000000000 to update this trace.';
      return;
    }
    get('[data-error]').textContent = '';
    minutes[mode.value] = time.valueAsNumber;
    query = { from: +from.value, to: +to.value, time: time.valueAsNumber, backward: mode.value === 'by' };
    frames = trace(network, query, closed);
    range.max = frames.length - 1;
    if (rebuild) {
      body.innerHTML = frames.slice(1).map(({ ride: r }, i) => `<tr>
        <td><button class="link" data-jump="${i + 1}" aria-label="Inspect trip ${r.id}">${r.id}</button></td>
        <td>${r.u} → ${r.v}</td><td>${r.depart}–${r.arrive}</td><td></td>
        <td><button data-close="${r.id}"></button></td></tr>`).join('');
    }
    get('[data-input]').textContent = [
      `${network.n} ${network.rides.length} ${closed.size + 1}`,
      ...(records ? records.split('\n') : []),
      ...Array.from(closed, (id) => `CLOSE ${id}`),
      `${mode.value.toUpperCase()} ${query.from} ${query.to} ${query.time}`,
    ].join('\n');
    compareJourneys();
    show(index);
  }

  function discardEdits() {
    field('count').value = network.n;
    field('rows').value = records;
    get('[data-edit-error]').textContent = '';
    details.open = false;
  }

  function setNetwork(data, start, end, experiment) {
    network = data;
    records = [...data.rides].sort((a, b) => a.id - b.id)
      .map((r) => [r.u, r.v, r.depart, r.arrive].join(' ')).join('\n');
    closed.clear();
    from.innerHTML = to.innerHTML = Array.from({ length: data.n },
      (_, i) => `<option>${i + 1}</option>`).join('');
    from.value = Math.min(start, data.n);
    to.value = Math.min(end, data.n);
    get('[data-experiment]').textContent = experiment;
    discardEdits();
    setMode();
  }

  function setMode() {
    get('[data-time]').textContent = mode.value === 'by' ? 'Deadline' : 'Ready minute';
    time.value = minutes[mode.value];
    refresh(0, true);
  }

  function loadExample() {
    const ex = examples[field('example').value];
    field('change').value = '0';
    minutes = { plan: ex.ready, by: ex.deadline };
    setNetwork(parseNetwork(ex.stops, ex.rows), 1, ex.to, ex.experiment);
  }

  get('[data-start]').onclick = () => show(0);
  get('[data-prev]').onclick = () => show(step - 1);
  get('[data-next]').onclick = () => show(step + 1);
  get('[data-end]').onclick = () => show(frames.length - 1);
  range.oninput = () => show(range.valueAsNumber);
  field('example').onchange = loadExample;
  field('change').onchange = compareJourneys;
  mode.onchange = setMode;
  from.onchange = to.onchange = () => refresh(0);
  time.oninput = () => refresh(0);
  get('[data-cancel]').onclick = discardEdits;
  editor.onsubmit = (event) => {
    event.preventDefault();
    try {
      const edited = parseNetwork(field('count').valueAsNumber, field('rows').value);
      field('example').value = 'custom';
      setNetwork(edited, +from.value, +to.value, 'Change the departure time of one service. Which arrivals are affected?');
    } catch (error) {
      get('[data-edit-error]').textContent = error.message;
    }
  };
  body.onclick = (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.jump) return show(+button.dataset.jump);
    if (!time.reportValidity()) return;
    const id = +button.dataset.close;
    if (closed.has(id)) closed.delete(id);
    else closed.add(id);
    refresh(step);
  };
  get('[data-open]').onclick = () => {
    if (!time.reportValidity()) return;
    closed.clear();
    refresh(step);
  };
  loadExample();
}
