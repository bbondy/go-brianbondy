// Sprig's grammar is data. Empty alternatives at the end of a line mean epsilon.
const grammar = [
  'E let id = E in E | if E then E else E | fn id => E | rec id id => E in E | S R',
  'R < S |',
  'S P T',
  'T + P T | - P T |',
  'P A M',
  'M * A M |',
  'A B K',
  'K ( E ) K |',
  'B id | num | true | false | ( E )'
];
const rules = grammar.flatMap(line => line.slice(2).split('|').map(part =>
  [line[0], part.trim() ? part.trim().split(' ') : []]));
const names = grammar.map(line => line[0]);
const table = new Map();
const starters = new Map(names.map(name => [name, new Set()]));
const after = new Map(names.map(name => [name, new Set()]));
const empty = new Set();
const key = (left, token) => left + ' ' + token;

function saturate(pass) {
  let before;
  const count = () => empty.size + [...starters.values(), ...after.values()]
    .reduce((sum, set) => sum + set.size, 0);
  do {
    before = count();
    for (const [left, right] of rules) pass(left, right);
  } while (before !== count());
}

function predict(right, boundary) {
  const choices = new Set();
  for (const token of right) {
    for (const first of starters.get(token) ?? [token]) choices.add(first);
    if (!empty.has(token)) return choices;
  }
  for (const token of boundary) choices.add(token);
  return choices;
}

saturate((left, right) => {
  if (right.every(s => empty.has(s))) empty.add(left);
  for (const token of predict(right, [])) starters.get(left).add(token);
});
after.get('E').add('$');
saturate((left, right) => {
  right.forEach((name, i) => {
    if (!after.has(name)) return;
    for (const token of predict(right.slice(i + 1), after.get(left))) after.get(name).add(token);
  });
});
for (const [left, right] of rules) {
  for (const token of predict(right, after.get(left))) {
    if (table.has(key(left, token))) throw Error('Prediction conflict');
    table.set(key(left, token), right);
  }
}

function scan(source) {
  if (source.length > 2000 || /[^\x00-\x7f]/.test(source)) throw Error('Use up to 2000 ASCII characters.');
  const tokens = [];
  for (const match of source.matchAll(/[a-z][a-z_0-9]*|[0-9]+|=>|[=+*()<-]|[^\s\x1c-\x1f]/g)) {
    const [word] = match;
    let kind = word;
    if (/^[a-z]/.test(word)) {
      if (!/^(let|in|if|then|else|fn|rec|true|false)$/.test(word)) kind = 'id';
    } else if (/^\d/.test(word)) {
      if (word.length > 9) throw Error('A number has more than nine digits at offset ' + match.index + '.');
      kind = 'num';
    } else if (!/^(=>|[=+*()<-])$/.test(word)) {
      throw Error('Unknown character at offset ' + match.index + '. Offsets start at zero.');
    }
    tokens.push({ kind, word, start: match.index, end: match.index + word.length });
  }
  if (tokens.length > 180) throw Error('Use at most 180 tokens.');
  tokens.push({ kind: '$', word: '$', start: source.length, end: source.length });
  return tokens;
}

// Each successful expansion returns a value to its parent after all children finish.
function parse(source, tokens, frames) {
  let cursor = 0;
  const stack = ['$', 'E'];
  function fail(expected) {
    const { start, word } = tokens[cursor];
    const prefix = source.slice(0, start).split('\n');
    throw Error('Line ' + prefix.length + ', column ' + (prefix.at(-1).length + 1) +
      '. Expected ' + expected + '. Found ' + (word === '$' ? 'end of input' : word) + '.');
  }
  function save(message) {
    frames.push({ cursor, token: tokens[cursor], stack: stack.slice(), message });
  }
  function visit() {
    const symbol = stack.at(-1);
    const { kind, word, start } = tokens[cursor];
    if (!starters.has(symbol)) {
      if (kind !== symbol) fail(symbol);
      save('Read ' + word + ' as ' + kind + '. Pop the terminal and advance.');
      stack.pop();
      cursor++;
      return word;
    }
    const rhs = table.get(key(symbol, kind));
    if (!rhs) {
      const options = rules.filter(([name]) => name === symbol)
        .flatMap(([, right]) => [...predict(right, after.get(symbol))]);
      fail(options.join(' or '));
    }
    save(symbol + ' → ' + (rhs.join(' ') || 'ε') + '. ' + (rhs.length
      ? 'Expand on ' + kind + '. Keep the lookahead.'
      : 'The boundary ' + kind + ' belongs to FOLLOW(' + symbol + '). Pop without reading.'));
    stack.pop();
    stack.push(...rhs.slice().reverse());
    const parts = rhs.map(() => visit());
    const end = tokens[cursor - 1]?.end ?? start;
    const node = (tag, ...args) => ({ tag, args, start, end });
    const [a, b, c, d, e, f, g] = parts;
    switch (symbol) {
      case 'B':
        if (a === '(') return { ...b, start, end };
        if (/^\d/.test(a)) return node('num', Number(a));
        if (a === 'true' || a === 'false') return node('bool', a === 'true');
        return node('name', a);
      case 'K': return rhs.length ? [b, ...d] : [];
      case 'A': return b.reduce((base, arg) => ({
        tag: 'call', args: [base, arg], start, end: source.indexOf(')', arg.end) + 1
      }), a);
      case 'T':
      case 'M': return rhs.length ? [[a, b], ...c] : [];
      case 'P':
      case 'S': return b.reduce((left, [op, right]) => ({
        tag: 'bin', args: [op, left, right], start, end: right.end
      }), a);
      case 'R': return parts;
      case 'E':
        if (a === 'let') return node('let', b, d, f);
        if (a === 'if') return node('if', b, d, f);
        if (a === 'fn') return node('fn', b, d);
        if (a === 'rec') return node('rec', b, c, e, g);
        return b.length ? node('bin', '<', a, b[1]) : a;
    }
  }
  const root = visit();
  if (tokens[cursor].kind !== '$') fail('end of input');
  save('Accept. Only the end marker remains and all tokens have been consumed.');
  return root;
}

const valueText = v => typeof v === 'object' ? 'fn ' + v.param : String(v);
const treeOf = node => [node.tag, ...node.args.map(a => a?.tag ? treeOf(a) : a)];

function evaluate(root, fuel, frames) {
  let calls = 0;
  function visit(node, env) {
    function record(message, visible = env) {
      frames.push({ node, env: visible, fuel, calls, message });
    }
    function stop(reason) {
      record('Stop with ' + reason + '. This expression cannot return a value.');
      throw Error(reason);
    }
    if (!fuel) stop('fuel');
    fuel--;
    const [a, b, c, d] = node.args;
    switch (node.tag) {
      case 'num':
      case 'bool':
        record('Return the literal ' + a + '.');
        return node.tag === 'num' ? BigInt(a) : a;
      case 'name':
        if (!env.has(a)) stop('unbound');
        record('Look up ' + a + '. The binding gives ' + valueText(env.get(a)) + '.');
        return env.get(a);
      case 'let': {
        record('Evaluate the initializer before binding ' + a + '.');
        const result = visit(b, env);
        const scope = new Map(env).set(a, result);
        return visit(c, scope);
      }
      case 'if': {
        record('Evaluate only the condition for now.');
        const test = visit(a, env);
        if (typeof test !== 'boolean') stop('type');
        record('The condition is ' + test + '. Enter only the ' + (test ? 'then' : 'else') + ' branch.');
        return visit(test ? b : c, env);
      }
      case 'bin': {
        record('Evaluate the left operand of ' + a + ', then the right.');
        const left = visit(b, env);
        const right = visit(c, env);
        if (typeof left !== 'bigint' || typeof right !== 'bigint') stop('type');
        const result = a === '+' ? left + right : a === '-' ? left - right :
          a === '*' ? left * right : left < right;
        if (typeof result === 'bigint' && result.toString(2).replace('-', '').length > 512) stop('integer limit');
        record(left + ' ' + a + ' ' + right + ' gives ' + result + '.');
        return result;
      }
      case 'fn':
        record('Create a closure for parameter ' + a + '. Save this environment and defer its body.');
        return { param: a, body: b, saved: env };
      case 'rec': {
        if (a === b) stop('duplicate');
        record('Bind recursive function ' + a + ' and defer its body until called.');
        const fn = { name: a, param: b, body: c, saved: env };
        return visit(d, new Map(env).set(a, fn));
      }
      case 'call': {
        record('Evaluate the callee, then the argument in this caller.');
        const fn = visit(a, env);
        const arg = visit(b, env);
        if (typeof fn !== 'object') stop('type');
        const scope = new Map(fn.saved);
        if (fn.name) scope.set(fn.name, fn);
        scope.set(fn.param, arg);
        calls++;
        record('Enter the saved environment with ' + fn.param + ' bound to ' + valueText(arg) + '.', scope);
        const value = visit(fn.body, scope);
        calls--;
        record('Return ' + valueText(value) + ' to this caller.');
        return value;
      }
    }
  }
  try {
    const value = visit(root, new Map());
    return typeof value === 'object' ? 'function' : String(value);
  } catch (error) {
    if (!['type', 'duplicate', 'fuel', 'unbound', 'integer limit'].includes(error.message)) throw error;
    return error.message;
  }
}

export function inspect(source, fuel = 300) {
  if (!Number.isInteger(fuel) || fuel < 0 || fuel > 500) throw Error('Use 0–500 whole fuel units.');
  const tokens = scan(source);
  const syntax = [], runtime = [];
  const tree = parse(source, tokens, syntax);
  const result = evaluate(tree, fuel, runtime);
  return { syntax, runtime, tree: treeOf(tree), result, tokens };
}

const examples = [
  ['Two values of x', 'let x = 4 in\nlet f = fn n => x + n in\nlet x = 9 in f(2)',
    'At the call to f, find x in the caller. Step into the saved environment. Which x will the addition read? Try replacing f(2) with f(x).'],
  ['A sleeping branch', 'if 2 < 5 then 12 else missing',
    'Find missing in the token list. Does the evaluator ever ask for its value? Reverse the comparison.'],
  ['Product before sum', '19 - 2 * 4 - 6',
    'Look at the operator at the root. Which operation finishes first? Try (19 - 2) * 4 - 6.'],
  ['A returned function', 'let shift = fn a => fn b => a - b in\nshift(10)(4)',
    'Pause after the first return. Where does the second function get its a? Reverse the arguments.'],
  ['Factorial', 'rec fact n =>\n  if n < 2 then 1 else n * fact(n - 1)\nin fact(4)',
    'Find the innermost call. Which values of n do you see as the products finish? Change the initial argument to zero.'],
  ['Out of fuel', 'rec loop n => loop(n + 1) in loop(0)',
    'Start with 20 units of fuel. When does the computation stop? Can you change the body so that it returns the first n greater than two?']
];

export function mount(root) {
  root.innerHTML = `
    <section class="sprig">
      <p>Write one Sprig expression. Follow the parser with a single token of lookahead or watch expressions run in their own scopes. No program leaves this page.</p>
      <form class="sheet">
        <div class="sprig-settings">
          <label>Program<select name="example"></select></label>
          <label>Fuel<input type="number" name="fuel" min="0" max="500" step="1" required></label>
        </div>
        <label>Sprig source<textarea name="source" rows="5" spellcheck="false" autocapitalize="off" aria-describedby="sprig-help"></textarea></label>
        <div class="row">
          <div class="actions"><button class="btn" type="submit">Run program</button>
            <button type="button" data-restore>Restore example</button></div>
          <span class="small" id="sprig-help">Ctrl or ⌘ + Enter to run</span>
        </div>
        <div role="alert"></div>
        <p class="small" data-investigate></p>
      </form>
      <div data-trace>
        <div role="group" aria-label="Trace phase" class="sprig-phase">
          <button data-mode="syntax">Parse · grammar</button>
          <button data-mode="runtime">Run · bindings</button>
        </div>
        <div class="sheet">
          <div class="row">
            <strong data-count></strong>
            <div class="actions">
              <button data-start>First</button><button data-prev>Back</button>
              <button data-next class="btn">Next step</button><button data-last>Finish</button>
            </div>
          </div>
          <input name="step" aria-label="Trace position" type="range" min="0" step="1">
          <div class="sprig-event" role="status" aria-live="polite"></div>
          <div class="sprig-board">
            <div><div class="eyebrow" data-caption></div><pre data-highlight tabindex="0"></pre></div>
            <div>
              <div class="eyebrow" data-state></div>
              <div data-values></div>
            </div>
          </div>
          <p class="small" data-rule></p>
          <p data-result role="status"></p>
        </div>
        <details class="fold">
          <summary>Token stream and syntax tree</summary>
          <p>Each token gives its zero-based start, kind and spelling. Compare the punctuation with the tree that remains after parsing.</p>
          <pre tabindex="0" data-tokens></pre>
          <h3>Abstract syntax tree</h3>
          <pre tabindex="0" data-tree></pre>
          <p>Try the tree and fuel together as input to <a class="link" href="#30">lesson 30</a>. Stay within its size and integer limits.</p>
          <pre tabindex="0" data-handoff></pre>
        </details>
      </div>
      <details class="fold">
        <summary>Grammar, FIRST and FOLLOW</summary>
        <p>Each row begins with a phrase name. The vertical bar separates alternatives. An empty alternative is shown as ε. The end marker is $.</p>
        <pre data-grammar tabindex="0"></pre>
        <label>Inspect a phrase<select name="symbol"></select></label>
        <pre data-facts tabindex="0"></pre>
        <p>Use FIRST to see which tokens can begin a phrase. When the phrase can disappear, check FOLLOW as well. Try K inside a call. Look for the token that lets another pair of parentheses start.</p>
        <a class="link" href="#11">Lesson 11 · FOLLOW</a>
      </details>
      <details class="fold">
        <summary>Limits and things to try</summary>
        <p>Use up to 2,000 ASCII characters and 180 tokens. Names start with a lowercase letter. Decimal literals may have up to nine digits. Calculated integers can have up to 512 bits of magnitude. Use 0–500 fuel units. Each visited expression spends one. Returning a value or explaining a choice takes no extra fuel.</p>
        <p>Parse and Run remember separate positions until you edit the program. Use the arrow keys on the slider to inspect a single transition. The active phrase is highlighted in the source.</p>
        <p>Download the kit for a Python interpreter and incremental tests. Open the <a class="link" href="#guide">project guide</a> for the full grammar and examples.</p>
      </details>
    </section>`;

  const get = selector => root.querySelector(selector);
  const field = name => get('[name="' + name + '"]');
  const source = field('source');
  const sample = field('example');
  const fuel = field('fuel');
  const phase = root.querySelectorAll('[data-mode]');
  const slider = field('step');
  const trace = get('[data-trace]');
  let mode = 'runtime';
  let run, cursor, program;

  function option(select, value, label) {
    const item = document.createElement('option');
    item.value = value;
    item.textContent = label;
    select.append(item);
  }
  examples.forEach(([title], i) => option(sample, i, title));
  names.forEach(name => option(field('symbol'), name, name));
  get('[data-grammar]').textContent = grammar.map(s =>
    s[0] + ' → ' + s.slice(2) + (s.endsWith('|') ? ' ε' : '')).join('\n');
  field('symbol').onchange = () => {
    const name = field('symbol').value;
    const list = items => [...items].sort().join(' ');
    const lines = [
      'Nullable  ' + (empty.has(name) ? 'yes' : 'no'),
      'FIRST     ' + list(starters.get(name)),
      'FOLLOW    ' + list(after.get(name)), '', 'Lookahead choices'
    ];
    for (const [left, right] of rules) {
      if (left === name) lines.push((right.join(' ') || 'ε') + '    on ' + list(predict(right, after.get(name))));
    }
    get('[data-facts]').textContent = lines.join('\n');
  };
  field('symbol').onchange();

  function render(i = cursor[mode]) {
    const parsing = mode === 'syntax';
    const last = run[mode].length - 1;
    const frame = run[mode][i];
    cursor[mode] = i;
    for (const button of phase) button.setAttribute('aria-pressed', button.dataset.mode === mode);
    const focused = root.querySelector('button:focus');
    get('[data-start]').disabled = get('[data-prev]').disabled = i === 0;
    get('[data-next]').disabled = get('[data-last]').disabled = i === last;
    const progress = 'Step ' + (i + 1) + ' of ' + (last + 1);
    get('[data-count]').textContent = progress;
    slider.max = last;
    slider.value = i;
    slider.setAttribute('aria-valuetext', progress);
    if (focused?.disabled) slider.focus();

    const { start, end } = parsing ? frame.token : frame.node;
    const mark = document.createElement('mark');
    mark.textContent = program.slice(start, end) || '$';
    get('[data-highlight]').replaceChildren(program.slice(0, start), mark, program.slice(end));
    get('[data-caption]').textContent = parsing
      ? 'Lookahead · ' + frame.token.kind + ' · token ' + frame.cursor
      : frame.node.tag + ' · ' + frame.fuel + ' fuel · call depth ' + frame.calls;
    get('[data-state]').textContent = parsing ? 'Stack before step · top at right' : 'Current environment';
    const values = get('[data-values]');
    values.toggleAttribute('data-stack', parsing);
    values.replaceChildren();
    const items = parsing ? frame.stack : [...frame.env].map(([name, value]) => name + ' = ' + valueText(value));
    for (const value of items) {
      const chip = document.createElement('code');
      chip.textContent = value;
      values.append(chip);
    }
    if (!items.length) values.textContent = 'No bindings';
    get('[data-rule]').textContent = parsing
      ? 'The highlight marks the next token. The stack holds work still to do. Expand a rule or read a terminal.'
      : 'A closure saves the bindings where it was created. A call evaluates the argument in the caller before entering that saved scope.';
    const result = i === last && !parsing ? 'Result · ' + run.result : '';
    get('[data-result]').textContent = result;
    get('.sprig-event').textContent = frame.message;
  }

  function start() {
    program = source.value;
    try {
      run = inspect(program, fuel.valueAsNumber);
    } catch (error) {
      trace.hidden = true;
      get('[role="alert"]').textContent = error.message;
      return;
    }
    trace.hidden = false;
    get('[role="alert"]').textContent = '';
    cursor = { syntax: 0, runtime: 0 };
    get('[data-tokens]').textContent = run.tokens.slice(0, -1)
      .map(t => String(t.start).padStart(4) + '  ' + t.kind.padEnd(6) + '  ' + t.word).join('\n');
    get('[data-tree]').textContent = JSON.stringify(run.tree, null, 2);
    get('[data-handoff]').textContent = fuel.valueAsNumber <= 300
      ? JSON.stringify([run.tree, fuel.valueAsNumber]) : 'Choose at most 300 fuel and run again for lesson 30.';
    render();
  }

  function restore() {
    const [, text, question] = examples[sample.value];
    source.value = text;
    fuel.value = +sample.value === 5 ? 20 : 300;
    get('[data-investigate]').textContent = question;
    start();
  }

  sample.onchange = get('[data-restore]').onclick = restore;
  source.oninput = fuel.oninput = () => {
    trace.hidden = true;
    get('[role="alert"]').textContent = '';
    get('[data-investigate]').textContent = 'Run the program to refresh the trace.';
  };
  get('form').onsubmit = event => {
    event.preventDefault();
    start();
  };
  source.onkeydown = event => {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      get('form').requestSubmit();
    }
  };
  for (const button of phase) button.onclick = () => {
    mode = button.dataset.mode;
    render();
  };
  slider.oninput = () => render(slider.valueAsNumber);
  get('[data-prev]').onclick = () => render(cursor[mode] - 1);
  get('[data-next]').onclick = () => render(cursor[mode] + 1);
  get('[data-start]').onclick = () => render(0);
  get('[data-last]').onclick = () => render(run[mode].length - 1);
  restore();
}
