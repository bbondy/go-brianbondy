const $ = (s) => document.querySelector(s),
  main = $('#main'),
  all = units.flatMap((u) => u.items),
  pad = (n) => ('0' + n).slice(-2);
const E = (x) =>
  String(x)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
let passed = CourseProgress.quizzes();
const block = (s) => '<pre>' + E(s) + '</pre>';
const bars = (arr) =>
  arr
    .map(
      ([k, p]) =>
        '<div class="bar"><span>' +
        E(k) +
        '</span><div class="track"><b style="width:' +
        p * 100 +
        '%"></b></div><span>' +
        (p * 100).toFixed(1) +
        '%</span></div>',
    )
    .join('');
const metrics = (a) =>
  '<div class="metrics">' +
  a.map(([k, v]) => '<div><small>' + k + '</small><strong>' + E(v) + '</strong></div>').join('') +
  '</div>';
const field = (id, title, v, type = 'text', attr = '') =>
  '<div class="field"><label for="' +
  id +
  '">' +
  title +
  '</label><input id="' +
  id +
  '" type="' +
  type +
  '" value="' +
  E(v) +
  '" ' +
  attr +
  '></div>';
const range = (id, name, v, max, step = 1, min = 0) =>
  field(id, name, v, 'range', 'min="' + min + '" step="' + step + '" max="' + max + '"');
const jump = (l, n) =>
  '<a class="jump ' +
  (n === l.n ? 'active ' : '') +
  (passed.has(l.n) ? 'done' : '') +
  '" href="#' +
  l.n +
  '"><span class="no">' +
  (passed.has(l.n) ? '✓' : pad(l.n)) +
  '</span>' +
  E(l.title) +
  (l.task && CourseCheck.done('lab', l.n) ? ' · Code passed' : '') +
  '</a>';
function progress() {
  $('#progress').textContent = passed.size + ' / 40';
  $('#progress').title = 'Concept quizzes passed. Open the challenge list.';
  $('#toc').innerHTML = units
    .map(
      (u, i) =>
        '<div class="eyebrow">' +
        pad(i + 1) +
        ' · ' +
        u.title +
        '</div>' +
        u.items.map((l) => jump(l, Number(location.hash.slice(1)))).join(''),
    )
    .join('');
}
$('#progress').onclick = () => $('#index').showModal();
$('#close').onclick = () => $('#index').close();
$('#toc').onclick = (e) => {
  if (e.target.closest('a')) $('#index').close();
};
const data = {};
async function model(mode = 'base') {
  if (!data[mode])
    data[mode] = fetch('/static/courses/lab/' + mode + '.bin')
      .then((r) => {
        if (!r.ok) throw Error('Model file unavailable. Reload the page.');
        return r.arrayBuffer();
      })
      .catch((e) => {
        delete data[mode];
        throw e;
      });
  return new Decoder(await data[mode]);
}
function home() {
  main.innerHTML =
    '<section class="hero editorial-hero collection-hero"><div><div class="eyebrow">Python course &nbsp; / &nbsp; 40 challenges</div><h1>Build a language model from scratch</h1><p class="lede">Start by counting letters. Finish with a Transformer you trained, tested and taught to answer questions. Try the model here. Check your understanding in all 40 challenges and test 12 components in any language.</p><div class="actions"><a href="#' +
    (all.find((l) => !passed.has(l.n))?.n || 1) +
    '" class="btn">' +
    (passed.size === 40 ? 'Review course' : passed.size ? 'Continue course' : 'Start building') +
    '</a><a class="link" href="#kit">Get the Python kit</a></div></div><div id="live" class="model-demo"></div></section>' +
    CourseCheck.guide() +
    '<div class="row break"><h2>Course map</h2><span class="small">8 chapters · 5 challenges each</span></div><div class="grid">' +
    units
      .map((u, i) => {
        let count = u.items.filter((l) => passed.has(l.n)).length;
        return (
          '<a class="card" href="#' +
          (u.items.find((l) => !passed.has(l.n)) || u.items[0]).n +
          '"><div class="row"><span class="eyebrow">Chapter ' +
          pad(i + 1) +
          '</span><span class="number">' +
          pad(i * 5 + 1) +
          '–' +
          pad(i * 5 + 5) +
          '</span></div><h3>' +
          u.title +
          '</h3><p>' +
          u.intro +
          '</p><div class="row cardbot"><div class="track"><b style="width:' +
          count * 20 +
          '%"></b></div><span class="small">' +
          count +
          ' / 5 quizzes</span></div></a>'
        );
      })
      .join('') +
    '</div><div class="strip"><p><strong>What you’ll actually train</strong><br>117,376 parameters, two decoder blocks and a 48-token context. The same course explores billion-parameter designs and distributed training. This small model learns a synthetic world of eight animals.</p><a href="#36" class="btn outline">Explore scale</a></div>';
  live($('#live'), true);
}
async function live(root, compact = false, start = 'chat') {
  let mode = start,
    seq = 0,
    timer;
  function draw() {
    root.innerHTML =
      '<div class="row"><span class="eyebrow">Live model</span><div class="tabs"><button class="' +
      (mode === 'base' ? 'selected' : '') +
      '" data-mode="base">Base</button><button class="' +
      (mode === 'chat' ? 'selected' : '') +
      '" data-mode="chat">Chat</button></div></div><label for="prompt">' +
      (mode === 'chat' ? 'Ask about an animal' : 'Continue a sentence') +
      '</label><form class="inline"><input id="prompt" maxlength="180" autocomplete="off" value="' +
      (mode === 'chat' ? 'where does the fox live?' : 'the fox lives in') +
      '"><button class="btn" type="submit">Run</button></form><div class="output" aria-live="polite">Loading weights…</div><div class="small" id="probTitle"></div><div class="bars"></div>' +
      (compact
        ? '<div class="row small"><span>117K weights · runs on this device</span><a class="link" href="#lab">Experiment</a></div>'
        : '<div class="row"><div style="flex:1">' +
          range('temp', 'Temperature', 0, 2, 0.1) +
          '</div><span id="tv">0.0</span></div><div class="small">Try fox, owl, bee, fish, bird, bear, mouse or rabbit. Then try a whale. The model only knows its tiny training world. At zero temperature it picks the highest score. Bars show model probabilities before sampling.</div><div class="tokens" id="generated"></div>');
    root.querySelectorAll('[data-mode]').forEach(
      (b) =>
        (b.onclick = () => {
          mode = b.dataset.mode;
          draw();
        }),
    );
    root.querySelector('form').onsubmit = (e) => {
      e.preventDefault();
      run();
    };
    if (!compact)
      root.querySelector('#temp').oninput = (e) =>
        (root.querySelector('#tv').textContent = Number(e.target.value).toFixed(1));
    run();
  }
  async function run() {
    let me = ++seq;
    clearTimeout(timer);
    const r = (s) => root.querySelector(s),
      prompt = r('#prompt').value,
      chat = mode === 'chat',
      temp = compact ? 0 : Number(r('#temp').value);
    r('.bars').innerHTML = '';
    r('#probTitle').textContent = '';
    r('.output').textContent = 'Reading prompt…';
    if (!compact) r('#generated').innerHTML = '';
    try {
      let m = await model(mode);
      if (me !== seq || !root.isConnected) return;
      let logits = m.start(prompt, chat),
        ids = [],
        first = m.candidates(logits, 1),
        tokens = m.t;
      r('#probTitle').textContent = 'First prediction · top 10 normalized at T = 1';
      r('.bars').innerHTML = bars(first.slice(0, 3).map((k) => [m.label(k.id), k.p]));
      function step() {
        if (!root.isConnected || me !== seq) return;
        const choices = m.candidates(logits, temp);
        let x = Math.random(),
          id = choices.find((c) => (x -= c.p) < 0)?.id ?? choices.at(-1).id;
        if (id !== 258) ids.push(id);
        r('.output').innerHTML =
          (chat ? '' : E(prompt)) + '<span class="answer">' + E(m.decode(ids) || '〈end〉') + '</span>';
        if (!compact)
          r('#generated').innerHTML = ids
            .map((i) => '<div class="tok">' + E(m.label(i)) + '<small>' + i + '</small></div>')
            .join('');
        if (id !== 258 && ids.length + tokens < 48 && ids.length < 32) {
          logits = m.step(id);
          timer = setTimeout(step, compact ? 55 : 90);
        }
      }
      step();
    } catch (e) {
      if (seq === me) r('.output').textContent = e.message;
    }
  }
  draw();
}
const labs = {
  sample: 'Generate',
  token: 'Tokenizer',
  counts: 'Pairs',
  soft: 'Softmax',
  grad: 'Gradients',
  data: 'Labels',
  attention: 'Attention',
  rate: 'Schedule',
  curve: 'Training',
  budget: 'Scale',
};
function playground(kind) {
  if (!Object.hasOwn(labs, kind)) kind = 'sample';
  main.innerHTML =
    '<div class="reader"><div class="pagehead"><div class="eyebrow">Interactive experiments</div><h1>Playground</h1><p class="lede">Change one input at a time. All calculations happen in your browser.</p></div><div class="labpick">' +
    Object.entries(labs)
      .map(
        ([id, name]) =>
          '<a class="pill ' +
          (id === kind ? 'active' : '') +
          '" href="#lab-' +
          id +
          '">' +
          name +
          '</a>',
      )
      .join('') +
    '</div><div class="panel" id="experiment"></div><div class="actions"><a class="link" href="#' +
    all.find((l) => l.lab === kind).n +
    '">Open the related challenge</a></div></div>';
  experiment($('#experiment'), kind);
}
async function experiment(el, kind, n = 0) {
  if (kind === 'sample') {
    el.className = 'model-demo';
    return live(el, false, n === 28 ? 'base' : 'chat');
  }
  const local = (s) => el.querySelector(s),
    v = (id) => local('#' + id).value,
    N = (id) => +v(id);
  function mount(title, fields, f) {
    el.innerHTML = '<h3>' + title + '</h3><div class="lab">' + fields + '<div id="readout"></div></div>';
    let refresh = () => {
      local('#readout').innerHTML = f();
    };
    el.oninput = refresh;
    refresh();
  }
  if (kind === 'counts')
    mount(
      'What follows this letter?',
      field('corpus', 'Training text', 'abacabab', 'text', 'maxlength="100"') +
        field('letter', 'Look after', 'a', 'text', 'maxlength="1"'),
      () => {
        let a = v('corpus'),
          items = new Map(),
          k = 0;
        for (let i = 0; i < a.length - 1; i++)
          if (a[i] === v('letter')) {
            items.set(a[i + 1], (items.get(a[i + 1]) || 0) + 1);
            k++;
          }
        return (
          '<div class="mini">' +
          (k
            ? bars([...items].map(([c, f]) => [c === ' ' ? 'space' : c, f / k])) +
              k +
              ' observed transitions.'
            : 'No following character in this sample.') +
          '</div>'
        );
      },
    );
  if (kind === 'soft')
    mount(
      'From logits to probabilities',
      field('logits', 'Three scores, separated by spaces', '3 1 0') +
        range('temp2', 'Temperature', 1, 3, 0.1, 0.1),
      () => {
        let x = v('logits').trim().split(/\s+/).map(Number),
          t = N('temp2');
        if (x.length !== 3 || !x.every((a) => Number.isFinite(a) && Math.abs(a) < 1e6))
          return 'Enter three numbers under a million in magnitude.';
        let p = probs(x, t);
        return (
          metrics([
            ['Temperature', t.toFixed(1)],
            ['Loss if A is correct', (-Math.log(p[0])).toFixed(3)],
          ]) + bars(p.map((p, i) => ['ABC'[i], p]))
        );
      },
    );
  if (kind === 'grad')
    mount(
      'Follow the slope',
      '<p>Minimize (w − 3)². A step subtracts the gradient times the learning rate.</p>' +
        range('w', 'Starting weight', -1, 7, 0.1, -5) +
        range('eta', 'Learning rate', 0.2, 1.3, 0.05, 0),
      () => {
        let w = N('w'),
          g = 2 * (w - 3),
          eta = N('eta'),
          next = w - eta * g;
        return (
          metrics([
            ['Weight', w],
            ['Gradient', g.toFixed(2)],
            ['Rate', eta],
          ]) +
          '<div class="mini">New weight <b>' +
          next.toFixed(3) +
          '</b><br>Loss changes from ' +
          ((w - 3) ** 2).toFixed(3) +
          ' to ' +
          ((next - 3) ** 2).toFixed(3) +
          '</div>'
        );
      },
    );
  if (kind === 'data')
    mount(
      'Predict the next ID',
      field('stream', 'Token IDs', '8 4 2 7 1', 'text', 'maxlength="64"'),
      () => {
        let a = v('stream').trim().split(/\s+/);
        if (a.length < 2 || a.some((x) => !/^\d+$/.test(x))) return 'Enter two or more integer IDs.';
        return (
          '<div class="tokens">' +
          a
            .slice(0, -1)
            .map(
              (x, j) => '<div class="tok">' + E(x) + '<small>target ' + E(a[j + 1]) + '</small></div>',
            )
            .join('') +
          '</div><p>One prediction at each position. The last ID is only a target.</p>'
        );
      },
    );
  if (kind === 'attention')
    mount(
      'Which tokens can attend?',
      '<p>Illustrative scores for four positions. Future positions must receive zero probability.</p>' +
        range('pos', 'Query position, starting at zero', 1, 3) +
        '<label><input style="width:auto" id="mask" type="checkbox" checked> Apply the causal mask</label>',
      () => {
        let p = N('pos'),
          mask = local('#mask').checked,
          weights = probs([1, 2, 0.7, 3].map((x, i) => (mask && i > p ? -Infinity : x)));
        return (
          '<div class="mini">Query at ' +
          p +
          ' · ' +
          ['the', 'fox', 'runs', 'home'][p] +
          bars(weights.map((x, i) => [['the', 'fox', 'runs', 'home'][i], x])) +
          '<b>Future weight ' +
          (weights.slice(p + 1).reduce((a, b) => a + b, 0) * 100).toFixed(1) +
          '%</b></div>'
        );
      },
    );
  if (kind === 'rate')
    mount('Warmup and cosine decay', range('step', 'Training step', 30, 600, 1, 1), () => {
      let i = N('step'),
        lr =
          i <= 30 ? (0.003 * i) / 30 : 0.003 * (0.1 + 0.45 * (1 + Math.cos((Math.PI * (i - 30)) / 570)));
      return metrics([
        ['Step', i],
        ['Learning rate', lr.toFixed(6)],
      ]);
    });
  if (kind === 'budget') {
    el.innerHTML =
      '<h3>Model budget</h3><div class="lab"><div class="actions"><button class="pill" id="tiny">Laptop</button><button class="pill" id="large">Billion scale</button></div><div class="grid">' +
      ['Vocabulary', 'Width', 'MLP width', 'Layers', 'Context']
        .map((name, i) =>
          field('dim' + i, name, [357, 64, 160, 2, 48][i], 'number', 'min="1" max="1000000"'),
        )
        .join('') +
      '</div><div id="readout"></div></div>';
    function draw() {
      let a = [0, 1, 2, 3, 4].map((i) => N('dim' + i)),
        [V, C, F, L, T] = a,
        P = V * C + L * (4 * C * C + 3 * C * F + 2 * C) + C;
      local('#readout').innerHTML =
        a.every((x) => Number.isInteger(x) && x > 0 && x <= 1e6) && Number.isSafeInteger(P)
          ? '<div class="mini">Parameters<br><b style="font-size:25px">' +
            P.toLocaleString('en-US') +
            '</b>' +
            metrics([
              ['Training state', ((16 * P) / 1e9).toFixed(4) + ' GB'],
              ['FP32 KV cache', ((8 * L * C * T) / 1e6).toFixed(3) + ' MB'],
            ]) +
            '</div><p class="small">One sequence. Training state excludes activations and overhead. These are estimates, not allocations.</p>'
          : 'Enter positive whole dimensions within the supported range.';
    }
    function preset(a) {
      a.forEach((x, i) => (local('#dim' + i).value = x));
      draw();
    }
    local('#tiny').onclick = () => preset([357, 64, 160, 2, 48]);
    local('#large').onclick = () => preset([32000, 2048, 5504, 16, 2048]);
    el.oninput = draw;
    draw();
  }
  if (kind === 'curve' || kind === 'token') {
    el.textContent = 'Loading the training run…';
    try {
      let m = await model();
      if (kind === 'token')
        mount(
          'Inspect the learned vocabulary',
          field('sentence', 'Text to encode', 'the fox lives in', 'text', 'maxlength="130"'),
          () => {
            let str = v('sentence'),
              ids = m.encode(str);
            return (
              '<div class="tokens">' +
              ids
                .map((i) => '<div class="tok">' + E(m.label(i)) + '<small>' + i + '</small></div>')
                .join('') +
              '</div>' +
              metrics([
                ['UTF-8 bytes', new TextEncoder().encode(str).length],
                ['Model tokens', ids.length],
                ['Round trip', m.decode(ids) === str ? 'Exact' : 'Check'],
              ])
            );
          },
        );
      else
        mount(
          'Measured validation loss',
          range('point', 'Inspect a recorded checkpoint', 12, 12),
          () => {
            let hist = m.history,
              [s, l] = hist[N('point')],
              points = hist.map(([t, v]) => [16 + t * 0.72, 149 - v * 22]);
            return (
              '<svg viewBox="0 0 464 165" role="img" aria-label="Validation loss by step"><path d="M16 9V149H448" stroke="currentColor" fill="none"/><polyline points="' +
              points.map((p) => p.join(',')).join(' ') +
              '" fill="none" stroke="currentColor" stroke-width="3"/>' +
              points
                .map(
                  ([x, y], i) =>
                    '<circle cx="' +
                    x +
                    '" cy="' +
                    y +
                    '" r="' +
                    (i === N('point') ? 6 : 3) +
                    '" fill="' +
                    (i === N('point') ? 'var(--heading-color)' : 'currentColor') +
                    '"/>',
                )
                .join('') +
              '</svg>' +
              metrics([
                ['Step', s],
                ['Loss · nats', l.toFixed(4)],
                ['Perplexity', Math.exp(l).toFixed(2)],
              ]) +
              '<p class="small">Actual CPU run · held-out synthetic stories · points every 50 steps</p>'
            );
          },
        );
    } catch (e) {
      el.textContent = e.message;
    }
  }
}
function commands(s) {
  return s.replace(/python [A-Za-z0-9_.-]+/g, (x) => '<code>' + x + '</code>');
}
function lesson(n) {
  const l = all[n - 1],
    i = Math.floor((n - 1) / 5),
    u = units[i];
  main.innerHTML =
    '<div class="study"><aside class="side"><div class="unit">Chapter ' +
    pad(i + 1) +
    ' of 08</div><h3>' +
    u.title +
    '</h3>' +
    u.items.map((d) => jump(d, n)).join('') +
    '<button id="allLessons" class="link">All challenges</button></aside><article class="stage"><div class="row"><span class="eyebrow">Challenge ' +
    pad(n) +
    ' / 40</span><a class="link compact" href="#kit">Python kit</a></div><h1>' +
    l.title +
    '</h1><p class="lede">' +
    l.goal +
    '</p><section class="sheet"><h3>How it works</h3><p>' +
    E(l.explain) +
    '</p></section>' +
    CourseCheck.figure(n) +
    '<div class="panel" id="experiment"></div><section class="sheet"><h3>Your build</h3><p>' +
    commands(E(l.job)) +
    '</p>' +
    (l.task
      ? '<div class="strip"><div><b>Python task ' +
        l.task +
        ' of 12</b><br>Fill in <code>starter/tasks.py</code> and run</div><code>python starter/grade.py ' +
        l.task +
        '</code></div>'
      : '') +
    '</section><div id="checker"></div><br><details><summary>Inspect the working Python</summary><p class="small">Excerpt from the complete project. Open the named file in the kit for imports and surrounding code.</p>' +
    l.blocks
      .map(
        ([file, src]) =>
          '<div class="row file"><strong>' +
          file +
          '</strong><button class="link copy">Copy</button></div>' +
          block(src),
      )
      .join('') +
    '</details><section class="check"><div class="eyebrow">Check your understanding</div><p>' +
    E(l.q) +
    '</p><form class="inline" id="quiz"><input aria-label="Numerical answer" required inputmode="decimal" placeholder="Your answer" id="number"><button type="submit" class="btn">Check</button></form><div id="feedback" role="status" class="status"></div><button class="link compact" id="show">Explain the answer</button></section><div class="row next"><a class="link" href="#' +
    (n === 1 ? 'home' : n - 1) +
    '">' +
    (n === 1 ? 'Course map' : 'Previous') +
    '</a><a class="btn" href="#' +
    (n === 40 ? 'home' : n + 1) +
    '">' +
    (n === 40 ? 'Back to course' : pad(n + 1) + ' · ' + all[n].title) +
    '</a></div></article></div>';
  if (l.task) CourseCheck.mount('lab', n, progress);
  $('#allLessons').onclick = () => $('#index').showModal();
  experiment($('#experiment'), l.lab, n);
  const result = () =>
    ($('#feedback').innerHTML =
      '<p class="checked">Correct · ' + l.a + '</p><p>' + E(l.answer) + '</p>');
  if (passed.has(n)) result();
  $('#quiz').onsubmit = (e) => {
    e.preventDefault();
    const str = $('#number').value.trim(),
      num = Number(str.replaceAll(',', ''));
    if (
      /^(?:(?:\d+|\d{1,3}(?:,\d{3})+)\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(str) &&
      Number.isFinite(num) &&
      Math.abs(num - Number(l.a)) <= (l.a.includes('.') ? Math.min(0.00051, Number(l.a) * 0.0016) : 1e-8)
    ) {
      const saved = CourseProgress.saveQuiz(n);
      passed = CourseProgress.quizzes();
      progress();
      result();
      if (!saved)
        $('#feedback').append('Browser storage is unavailable. Your progress could not be saved.');
      else if (CourseProgress.finalReady())
        $('#feedback').append('Your final check is ready at the top of this page.');
      let a = $('.jump.active .no');
      if (a && saved) a.textContent = '✓';
    } else
      $('#feedback').innerHTML =
        '<p class="warning">Try again. Check the units and the numbers in the question.</p>';
  };
  $('#show').onclick = () =>
    ($('#feedback').innerHTML = '<p><b>' + l.a + '</b> · ' + E(l.answer) + '</p>');
}
function kit() {
  main.innerHTML =
    '<div class="reader"><div class="pagehead"><div class="eyebrow">Local build · Python 3.12</div><h1>Train it yourself</h1><p class="lede">One small project, from a blank vocabulary to a local text generator. No pretrained weights, hosted inference or API key required.</p><div class="actions"><a class="btn" href="/static/courses/lab/kit.zip" download>Download Python kit</a><a class="link" href="#1">Start the course</a></div></div>' +
    '<section class="sheet"><h2>Recommended folders for course checks</h2><p>Keep <a class="link" href="/courses/lab.py" download>lab.py</a> in <code>token-lab/</code>. For each challenge with code checks, make a folder with the challenge number. Save your standalone program inside it.</p>' +
    block('token-lab/\n├── lab.py\n├── 1/\n│   └── solution.py\n└── 2/\n    └── solution.py') +
    '<p>Start in <code>token-lab/</code>. The first command opens the challenge folder. The second runs its tests using the checker one level up. Substitute your own run command after the challenge number.</p>' +
    block('cd 1\npython3 ../lab.py 1 python3 solution.py') +
    '<p>Run <code>cd ..</code> to return to the main folder for the Python kit. Its starter tasks use a separate grader.</p></section>' +
    '<section class="sheet"><h2>Before training, try three tokens</h2><p>Write A B C on paper. For next-token prediction, slide a copy of the sequence one place to the left. Each position gets the next symbol as its target. Stop when there is no next symbol.</p>' +
    block('Position       0    1\nInput          A    B\nTarget         B    C') +
    '<p>Now replace C with D. The second target should change. The first prediction should stay the same when the weights are fixed and randomness is off. If it changes, inspect the <a class="link" href="#16">causal mask</a>. If the inputs and targets match at every position, check the shift before trusting a low training loss.</p></section>' +
    '<section class="sheet"><h2>1. Start from the kit</h2><p>Unzip the folder, open a terminal in <code>token-lab</code> and use a fresh environment. The first file uses only Python. PyTorch supplies tensors and automatic differentiation for the larger build.</p>' +
    block(
      'python3 -m venv .venv\nsource .venv/bin/activate\npython -m pip install -r requirements.txt\npython foundations.py\npython check.py --full',
    ) +
    '<p>On Windows, activate with <code>.venv\\Scripts\\Activate.ps1</code> in PowerShell. The complete reference files run as supplied.</p><h3>Work through the missing pieces</h3><p>Open <code>starter/tasks.py</code>. The 12 starter tasks are separate from the working model so you can compare behavior as you implement. Run individual tests from the main folder.</p>' +
    block('python starter/grade.py 1\npython starter/grade.py') +
    '<p>For the full build, recreate the reference modules in a new folder as you work through the course. Use the tests to check the assembled model. Web checks cover concepts and track your progress. Python exercises run on your computer.</p></section><section class="sheet"><h2>2. Train from random weights</h2>' +
    block(
      'python train.py --steps 30 --out smoke.pt\npython train.py\npython generate.py base.pt "the fox lives in" --temperature 0',
    ) +
    '<p>The default CPU run trains a two-layer Transformer on 1,152 generated stories. The 48-token limit includes the prompt. Training writes checkpoints into the working folder. Use a different <code>--out</code> to preserve older runs.</p></section><section class="sheet"><h2>3. Teach it to answer</h2>' +
    block(
      'python train.py --chat base.pt\npython generate.py chat.pt "where does the fox live?" --chat --temperature 0\npython evaluate.py chat.pt\npython preference.py chat.pt\npython serve.py chat.pt --chat',
    ) +
    '<p>Try a different animal and an unfamiliar question. See README.md for testing the local endpoint, substituting your own data and saving a custom tokenizer. No private data is needed.</p></section><section class="sheet"><h2>4. Scale deliberately</h2><p>Try a wider model for 20 steps. Use the <a href="#lab-budget" class="link">memory calculator</a> before stepping up further.</p>' +
    block(
      'python train.py --width 128 --heads 4 --layers 4 --hidden 352 --context 96 --batch 4 --steps 20 --out medium.pt',
    ) +
    '<p>The full CPU path was tested. The optional multi-worker example could not complete here because the environment restricted networking. The billion-parameter configuration is a sizing exercise. No billion-parameter model was trained for this course.</p></section><p>All project files and the 12 starter tasks are in the <a class="link" href="/static/courses/lab/kit.zip" download>Python kit</a>.</p></div>';
}
function render() {
  if ($('#index').open) $('#index').close();
  let route = location.hash.slice(1),
    n = Number(route),
    key = route.startsWith('lab') ? 'lab' : route === 'kit' ? 'kit' : 'home';
  document
    .querySelectorAll('nav .tabs a')
    .forEach((a) => a.classList.toggle('active', a.hash === '#' + key));
  if (Number.isInteger(n) && n >= 1 && n <= 40) lesson(n);
  else if (key === 'lab') playground(route.slice(4));
  else if (key === 'kit') kit();
  else home();
  document.title = main.querySelector('h1').textContent + ' · Token Lab';
  progress();
  window.scrollTo(0, 0);
}
document.addEventListener('click', async (e) => {
  if (!e.target.matches('.copy')) return;
  const code = e.target.parentElement.nextElementSibling;
  try {
    await navigator.clipboard.writeText(code.textContent);
    e.target.textContent = 'Copied';
  } catch {
    let r = document.createRange();
    r.selectNodeContents(code);
    getSelection().removeAllRanges();
    getSelection().addRange(r);
    e.target.textContent = 'Selected';
  }
});
window.addEventListener('hashchange', render);
render();
