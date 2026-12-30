// Scrub a recorded flight without changing the active game.
import * as engine from './cabinet.js';
import {traceTape} from './flight.js';

const starts = ['R11', 'R12', 'U3 R12', 'U2 R7'];
const sampleTapes = [
  'R11 L11',
  'D2 R12 L12 U2 U3 R12 L12 D3',
  'W9 U3 R7 D1 R5 D3 D1 L12 U2 U3 R9 D4 R3 D1 L12 U2',
  'U2 R5 D4 R5 D1 R2 U4 L6 D4 L6 U3 U2 R5 D4 R8 U3 L7 D4 L6 U3 U2 R7 L1 D5 L6 U3',
];
const targetTimes = [183, 513, 651, 1039];

export function installReplay(root, rules) {
  const panel = document.createElement('details');
  panel.className = 'ef-editor ef-pilot';
  panel.innerHTML = `
    <summary>Test pilot · Program a flight</summary>
    <p>Write a sequence of moves that delivers every ember without a crash. Each move starts and ends at rest. The mission ends immediately on the last delivery. This replay runs separately from your game.</p>
    <p>Use L, R, U or D followed by 1–15 tiles. Use W followed by 1–999 ticks to wait. Try <code>R11</code> on First light, then add <code>L11</code> to bring the ember home.</p>
    <label>Flight chart <select data-chart></select></label>
    <label>Flight tape
      <textarea data-input spellcheck="false" autocapitalize="characters" rows="3" maxlength="2048"></textarea>
    </label>
    <div class="ef-actions">
      <button type="button" class="ef-action" data-run>Test tape</button>
      <button type="button" data-show aria-expanded="false">Reveal example route</button>
    </div>
    <div data-example hidden>
      <pre></pre>
      <button type="button" data-try>Replay this route</button>
    </div>
    <p role="status" data-status></p>
    <div data-result hidden>
      <canvas class="ef-sky" width="192" height="108" aria-label="Recorded flight"></canvas>
      <label>Replay tick <input type="range" min="0" step="1" data-time></label>
      <div class="ef-actions">
        <button type="button" data-play>Watch replay</button>
        <button type="button" data-back>Previous tick</button>
        <button type="button" data-next>Next tick</button>
        <label><input type="checkbox" data-boxes> Show boundaries</label>
      </div>
      <div data-readout></div>
      <p>Jump to a pickup, delivery or obstacle. Step back once to inspect the preceding tick.</p>
      <div class="ef-actions" data-events></div>
    </div>
    <p>Try the other charts, then build a route finder with <code>PILOT.md</code> in the project kit. The kit uses your own game rules. Finish them before testing flights locally.</p>`;
  root.querySelector('.ef-game').append(panel);
  const find = selector => panel.querySelector(selector);
  const chart = find('[data-chart]');
  const tape = find('[data-input]');
  const time = find('[data-time]');
  const play = find('[data-play]');
  const result = find('[data-result]');
  const canvas = find('canvas');
  const boxes = find('[data-boxes]');
  const show = find('[data-show]');
  const status = find('[data-status]');
  const drawRecord = engine.createViewer(canvas, rules);
  const drafts = starts.slice();
  engine.charts.forEach((item, i) => chart.add(new Option(item.name, i)));
  let timer = null, records = [];

  function stop() {
    clearInterval(timer);
    timer = null;
    play.textContent = 'Watch replay';
  }

  function display(index) {
    const {state: g, command, key} = records[index];
    const description = 'Tick ' + index + ' / ' + time.max + ' · ' + command +
      ' · Key mask ' + key + ' · Cargo ' + g.held + ' · Bank ' + g.bank +
      ' · Centre (' + g.x + ', ' + g.y + ') · Velocity (' + g.vx + ', ' + g.vy + ')';
    time.value = index;
    drawRecord(g, boxes.checked);
    canvas.setAttribute('aria-label', description);
    find('[data-readout]').textContent = description;
    find('[data-back]').disabled = !index;
    find('[data-next]').disabled = index === records.length - 1;
    if (index === records.length - 1) stop();
  }

  function jump(i) {
    stop();
    display(i);
  }

  function clear() {
    stop();
    result.hidden = true;
    status.textContent = 'Target for the reference pilot · ' + targetTimes[+chart.value] + ' ticks';
  }

  function test() {
    clear();
    try {
      const {records: run, events, success} = traceTape(engine, rules, engine.charts[+chart.value], tape.value);
      const last = run.length - 1;
      records = run;
      time.max = last;
      const elapsed = last + (last === 1 ? ' tick' : ' ticks');
      const event = events.at(-1)?.action || 'Try a different route.';
      status.textContent = success
        ? 'Delivered every ember in ' + elapsed + '. Score ' + records[last].state.score + '.'
        : 'Incomplete after ' + elapsed + '. ' + event.replace(/\.?$/, '.') +
          (records[last].state.held ? ' Return to the dock.' : '');
      const links = find('[data-events]');
      links.replaceChildren();
      for (const {tick, action} of events) {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = tick + ' · ' + action;
        b.onclick = () => jump(tick);
        links.append(b);
      }
      if (!events.length) links.textContent = 'No events yet.';
      display(last);
      result.hidden = false;
    } catch (error) {
      status.textContent = error.message;
    }
  }

  function reveal(value) {
    find('[data-example]').hidden = !value;
    show.textContent = value ? 'Hide example route' : 'Reveal example route';
    show.setAttribute('aria-expanded', String(value));
    find('pre').textContent = value ? sampleTapes[+chart.value] : '';
  }

  chart.onchange = () => {
    tape.value = drafts[+chart.value];
    reveal(false);
    clear();
  };
  tape.oninput = () => {
    drafts[+chart.value] = tape.value;
    clear();
  };
  show.onclick = () => reveal(find('[data-example]').hidden);
  find('[data-try]').onclick = () => {
    tape.value = drafts[+chart.value] = sampleTapes[+chart.value];
    test();
  };
  find('[data-run]').onclick = test;
  time.oninput = boxes.onchange = () => jump(+time.value);
  find('[data-back]').onclick = () => jump(+time.value - 1);
  find('[data-next]').onclick = () => jump(+time.value + 1);
  play.onclick = () => {
    if (timer) return stop();
    if (time.value === time.max) display(0);
    play.textContent = 'Pause replay';
    timer = setInterval(() => display(+time.value + 1), 20);
  };
  panel.ontoggle = () => { if (!panel.open) stop(); };
  const visibility = () => { if (document.hidden) stop(); };
  document.addEventListener('visibilitychange', visibility);
  chart.onchange();
  return () => {
    stop();
    document.removeEventListener('visibilitychange', visibility);
  };
}
