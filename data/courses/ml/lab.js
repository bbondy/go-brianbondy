// Dockside. All data and state live in the current tab.
const models = ['Constant', 'Yesterday', 'Rain groups', 'Ridge'];
const counts = [12, 14, 13, 7, 8, 15, 12, 14, 6, 14, 13, 8, 13, 16, 7, 14, 8, 9,
  15, 14, 7, 10, 16, 17, 9, 12, 14, 8, 12, 11];
const flags = [0, 0, 1, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 0, 1, 1,
  0, 0, 1, 0, 0, 1, 0, 0];

export function series(index) {
  const rentals = counts.slice();
  const rain = flags.slice();
  if (index === 1) {
    for (let day = 1; day <= 29; day++) {
      rentals[day] = 5 + Math.floor(day / 2) + day % 2;
    }
  } else if (index === 2) {
    for (let day = 24; day <= 29; day++) rentals[day] += 9;
  }
  return {rentals, rain};
}

// Same four learning rules as the kit. Keep integer sums for exact ties.
export function fit(rows, id) {
  const n = rows.length;
  const sum = fn => rows.reduce((total, row) => total + fn(row), 0);
  const sx = sum(r => r.x);
  const sy = sum(r => r.y);
  const slopes = n * sum(r => r.x*r.y) - sx*sy;
  const spread = n * (sum(r => r.x*r.x) + 4) - sx*sx;
  const mean = Math.round(sy / n);
  const group = [0, 1].map(flag => {
    const subset = rows.filter(r => r.rain === flag);
    return subset.length ? Math.round(subset.reduce((s, r) => s + r.y, 0) / subset.length) : mean;
  });
  const slope = slopes / spread;
  const describe = [
    'Use the same rounded training mean every day · ' + mean,
    'Copy yesterday’s observed count. The lag updates each morning.',
    'Average days with the same forecast · dry ' + group[0] + ', wet ' + group[1] + '. An empty group uses the overall mean.',
    'Use yesterday’s count with slope ' + slope.toFixed(3) + ' and intercept ' +
      ((sy - slope*sx)/n).toFixed(3) + '. The slope penalty is 4. Round after prediction.'
  ];
  return {
    description: describe[id],
    predict({x, rain}) {
      if (id === 0) return mean;
      if (id === 1) return x;
      if (id === 2) return group[rain];
      return Math.max(0, Math.min(100, Math.round((sy*spread + (n*x-sx)*slopes)/(n*spread))));
    }
  };
}

function evaluate(train, later, id) {
  const model = fit(train, id);
  const predictions = later.map(model.predict);
  const errors = later.map((r, j) => predictions[j] - r.y);
  const total = errors.reduce((s, v) => s + Math.abs(v), 0);
  const rmse = Math.sqrt(errors.reduce((s, v) => s + v*v, 0) / later.length);
  const groups = [0, 1].map(flag => {
    const subset = errors.filter((e, j) => later[j].rain === flag);
    const sum = subset.reduce((s, e) => s + Math.abs(e), 0);
    return {count: subset.length, mae: subset.length ? sum / subset.length : null};
  });
  return {model, predictions, errors, total, rmse, groups};
}

export function study(history, open) {
  const rows = history.rain.slice(0, open ? 29 : 23).map((rain, i) => ({
    day: i + 1, x: history.rentals[i], y: history.rentals[i+1], rain
  }));
  const training = rows.slice(0, 17);
  const validation = rows.slice(17, 23);
  const results = models.map((_, id) => evaluate(training, validation, id));
  const winner = results.reduce((best, r, i) => r.total < results[best].total ? i : best, 0);
  const trial = open ? evaluate(rows.slice(0, 23), rows.slice(23), winner) : null;
  const baseline = open ? evaluate(rows.slice(0, 23), rows.slice(23), 0) : null;
  return {rows, results, winner, trial, baseline};
}

function chart(rows, predictions, day, open) {
  // Adaptive vertical scale. A solid dot is observed and an outlined square forecast.
  const max = Math.max(20, ...rows.map(r => r.y), ...predictions);
  const ceiling = Math.ceil(max / 10) * 10;
  const y = value => 202 - value * 164 / ceiling;
  const x = i => 46 + 20*i;
  const start = open ? 23 : 17;
  const nodes = [];
  function label(cx, cy, value, anchor = 'middle') {
    nodes.push('<text x="' + cx + '" y="' + cy + '" text-anchor="' + anchor + '">' + value + '</text>');
  }
  nodes.push('<rect class="ds-shade" x="' + (x(start)-10) + '" y="27" width="120" height="181"/>');
  if (!open) nodes.push('<rect class="ds-lock" x="496" y="27" width="120" height="181"/>');
  label(206, 18, open ? 'Refit · days 1–23' : 'Fit · days 1–17');
  label(436, 18, open ? '' : 'Validate');
  label(556, 18, open ? 'Test' : 'Sealed');
  if (!open) label(556, 120, '6 days');
  for (let v = 0; v <= ceiling; v += 10) {
    nodes.push('<path class="ds-rule" d="M36 ' + y(v) + ' H616"/>');
    label(27, y(v)+5, v, 'end');
  }
  for (const i of [0, 4, 9, 14, 17, 22, 28]) label(x(i), 229, i+1);
  nodes.push('<path class="ds-cursor" d="M' + x(day-1) + ' 28 V207"/>');
  nodes.push('<polyline class="ds-real" points="' + rows.map((r,i) => x(i)+','+y(r.y)).join(' ') + '"/>');
  rows.forEach((r,i) => nodes.push('<circle class="ds-dot" cx="' + x(i) + '" cy="' + y(r.y) + '" r="4"/>'));
  predictions.forEach((p,j) => {
    const i = start + j;
    const top = y(p);
    nodes.push('<path class="ds-error" d="M' + x(i) + ' ' + y(rows[i].y) + ' V' + top + '"/>');
    nodes.push('<rect class="ds-pred" x="' + (x(i)-6) + '" y="' + (top-6) + '" width="12" height="12"/>');
  });
  return nodes.join('');
}

export function mount(root) {
  root.innerHTML = `<section class="ds-lab">
    <div class="ds-head">
      <label>Rental history
        <select data-set>
          <option value="0">Dockside · standard week pattern</option>
          <option value="1">Growing station</option>
          <option value="2">Festival during test</option>
        </select>
      </label>
      <button type="button" data-reset>Reset experiment</button>
    </div>
    <p>Use 17 mornings to fit four forecasts. Compare their next six days before opening the final six. The data are synthetic. Each morning we know yesterday’s rentals and today’s rain forecast.</p>
    <div class="ds-choices" role="group" aria-label="Inspect a validation model"></div>
    <p class="ds-description"></p>
    <figure>
      <figcaption><strong>Daily rentals</strong><span>● Observed</span><span class="ds-key">□ Forecast</span></figcaption>
      <svg viewBox="0 0 636 242" role="img" aria-label="Daily rentals and forecasts. Vertical segments show misses. Exact values follow in the day inspector."></svg>
    </figure>
    <div class="ds-inspector">
      <label><span data-current></span><input data-day type="range" min="1" max="23" value="18"></label>
      <output data-point></output>
      <div class="ds-edit">
        <label>Observed rentals <input data-count type="number" min="0" max="30" step="1"></label>
        <label><input type="checkbox" data-rain> Rain forecast</label>
      </div>
      <small data-help></small>
    </div>
    <div class="ds-metrics" aria-live="polite"></div>
    <div class="ds-audit"></div>
    <div class="ds-action">
      <p data-best></p>
      <button type="button" data-open>Refit and open test</button>
    </div>
    <details>
      <summary>Inspect all six forecasts</summary>
      <div class="ds-scroll"></div>
    </details>
    <p data-think></p>
  </section>`;
  const find = q => root.querySelector(q);
  const controls = new AbortController();
  const listen = (target, name, handler) => target.addEventListener(name, handler, {signal: controls.signal});
  const picker = find('[data-set]');
  const slider = find('[data-day]');
  const number = find('[data-count]');
  const wet = find('[data-rain]');
  const openButton = find('[data-open]');
  const graphic = find('svg');
  const cards = find('.ds-choices');
  const buttons = models.map((name, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    listen(button, 'click', () => { selected = i; render(); });
    cards.append(button);
    return button;
  });
  let history, selected, open;
  function reset() {
    history = series(Number(picker.value));
    selected = 0;
    open = false;
    slider.value = '18';
    render();
  }
  function render() {
    const {rows, results, winner, trial, baseline} = study(history, open);
    const result = trial || results[selected];
    const first = open ? 24 : 18;
    slider.max = String(rows.length);
    const day = Number(slider.value);
    const point = rows[day-1];
    const index = day - first;
    buttons.forEach((button, i) => {
      button.innerHTML = models[i] + '<strong>' + results[i].total + '</strong><span>validation error</span>';
      button.setAttribute('aria-pressed', String(selected === i));
      button.disabled = open;
    });
    find('.ds-description').textContent = (open ? 'Refitted on 23 days. ' : '') + result.model.description;
    graphic.innerHTML = chart(rows, result.predictions, day, open);
    number.value = String(point.y);
    wet.checked = Boolean(point.rain);
    find('[data-current]').textContent = 'Day ' + day + ' · ' + (index < 0 ? (open ? 'Refit' : 'Training') : (open ? 'Test' : 'Validation'));
    find('[data-point]').textContent = 'Yesterday ' + point.x + ' · ' + (point.rain ? 'Wet' : 'Dry') + ' · Actual ' + point.y +
      (index < 0 ? '' : ' · Forecast ' + result.predictions[index] + ' · Error ' + result.errors[index]);
    find('.ds-edit').hidden = open;
    find('[data-help]').textContent = open
      ? 'The chosen model is locked. Select a day to inspect its measurements.'
      : 'Tap the chart or use the slider. Edit a count from 0 to 30. It also becomes the next morning’s lag. Try a wet forecast on a dry day.';
    const metric = (title, value) => '<div>' + title + '<strong>' + value + '</strong></div>';
    find('.ds-metrics').innerHTML = metric(open ? 'Test MAE' : 'Validation MAE', (result.total/6).toFixed(2)) +
      metric('RMSE', result.rmse.toFixed(2)) +
      result.groups.map(({mae,count}, i) => metric((i ? 'Wet' : 'Dry')+' MAE · n='+count,
        mae == null ? '—' : mae.toFixed(2))).join('');
    find('.ds-audit').textContent = 'MAE averages the six absolute misses. RMSE gives large misses extra weight. A dash means the slice is empty.';
    find('[data-best]').textContent = open
      ? models[winner] + ' scored ' + result.total + ' total test error. The refitted constant baseline scored ' + baseline.total +
        '. Reset to explore further. These test dates will be familiar.'
      : models[winner] + ' wins on total absolute error. Ties go to the first card. Opening test locks this winner regardless of which card you are inspecting.';
    openButton.hidden = open;
    picker.disabled = open;
    const table = rows.slice(-6).map(({day, rain, y}, i) =>
      '<tr><th scope="row">'+day+'</th><td>'+(rain?'Wet':'Dry')+'</td><td>'+ y +'</td><td>'+
      result.predictions[i]+'</td><td>'+result.errors[i]+'</td></tr>').join('');
    find('.ds-scroll').innerHTML = '<table><caption>' + models[selected] + ' · ' + (open ? 'Test' : 'Validation') +
      '</caption><thead><tr><th>Day</th><th>Flag</th><th>Actual</th><th>Forecast</th><th>Miss ±</th></tr></thead><tbody>' +
      table + '</tbody></table>';
    find('[data-think]').textContent = open
      ? 'Find the largest underprediction. Why could a popular new event change the test error even if the validation score never changed?'
      : 'Start by picking Yesterday. Find a sharp change in the line. What happens to the next forecast? Compare with Rain groups.';
  }
  listen(picker, 'change', reset);
  listen(find('[data-reset]'), 'click', () => { reset(); picker.focus(); });
  listen(slider, 'input', render);
  listen(number, 'change', () => {
    const count = number.valueAsNumber;
    if (!open && Number.isInteger(count) && count >= 0 && count <= 30) history.rentals[+slider.value] = count;
    render();
  });
  listen(wet, 'change', () => {
    if (!open) history.rain[Number(slider.value)-1] = Number(wet.checked);
    render();
  });
  listen(graphic, 'click', event => {
    const rect = graphic.getBoundingClientRect();
    const day = 1 + Math.round(((event.clientX-rect.left)*636/rect.width - 46) / 20);
    slider.value = String(Math.max(1, Math.min(Number(slider.max), day)));
    render();
  });
  listen(openButton, 'click', () => {
    selected = study(history, false).winner;
    open = true;
    slider.max = '29';
    slider.value = '24';
    render();
    slider.focus({preventScroll: true});
    graphic.scrollIntoView({block: 'center'});
  });
  reset();
  return () => controls.abort();
}
