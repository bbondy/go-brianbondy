// Chalk compiles to its own instruction set. Source text stays data throughout.
const reserved = new Set(['let', 'set', 'print', 'if', 'else', 'repeat']);
const ops = { '+': 'ADD', '-': 'SUB', '*': 'MUL', '<': 'LT', '==': 'EQ', neg: 'NEG' };
const limits = { chars: 512, steps: 10000, value: 1000000, count: 1000 };

class ChalkError extends Error {
  constructor(stage, token, message) {
    super(message);
    this.stage = stage;
    this.token = token;
  }
}

function sourceSize(text) {
  return text.length - Number(text.endsWith('\n'));
}

function scan(text, tokens) {
  if (sourceSize(text) > limits.chars) {
    throw new ChalkError('LIMIT', { i: limits.chars, word: '' }, 'Keep this example within 512 characters.');
  }
  // Enforce the kit's source contract even inside comments.
  const invalid = text.search(/[^\x00-\x7f]/u);
  if (invalid !== -1) {
    throw new ChalkError('LIMIT', { i: invalid, word: String.fromCodePoint(text.codePointAt(invalid)) },
      'Chalk source uses ASCII characters only, including in comments.');
  }
  let i = 0;
  while (i < text.length) {
    const start = i;
    const c = text[i++];
    if (' \t\n\r'.includes(c)) continue;
    if (c === '#') {
      while (i < text.length && text[i] !== '\n') i++;
      continue;
    }
    let kind = 'symbol';
    if (/[a-z]/.test(c)) {
      while (i < text.length && /[a-z0-9_]/.test(text[i])) i++;
      kind = reserved.has(text.slice(start, i)) ? 'keyword' : 'name';
    } else if (/[0-9]/.test(c)) {
      while (i < text.length && /[0-9]/.test(text[i])) i++;
      kind = 'integer';
      if (Number(text.slice(start, i)) > limits.value) {
        throw new ChalkError('LEX', { i: start, word: text.slice(start, i) },
          'An integer literal can be at most 1000000.');
      }
    } else if (text.startsWith('==', start)) {
      i++;
    } else if (!'+-*<=();{}'.includes(c)) {
      throw new ChalkError('LEX', { i: start, word: c },
        'This character does not start a Chalk token. Use lowercase names and the operators in the guide.');
    }
    tokens.push({ i: start, word: text.slice(start, i), kind });
  }
}

function parse(tokens, length) {
  let pos = 0;
  const peek = () => tokens[pos] || { i: length, word: '', kind: 'end' };
  const next = () => peek().word;
  function take(word) {
    const tok = peek();
    if (!tok.word || (word && tok.word !== word)) {
      throw new ChalkError('SYNTAX', tok, word ? 'Expected “' + word + '” here.' : 'Unexpected end of input.');
    }
    pos++;
    return tok;
  }
  const node = (tag, token, ...children) => ({ tag, token, children });
  function unary() {
    const tok = take();
    if (tok.kind === 'integer' || tok.kind === 'name') return node(tok.kind, tok);
    if (tok.word === '-') return node('neg', tok, unary());
    if (tok.word === '(') {
      const inside = expression();
      take(')');
      return inside;
    }
    throw new ChalkError('SYNTAX', tok, 'Expected an integer, name, minus sign or opening parenthesis.');
  }
  function product() {
    let value = unary();
    while (next() === '*') value = node('*', take(), value, unary());
    return value;
  }
  function sum() {
    let value = product();
    while (next() === '+' || next() === '-') value = node(next(), take(), value, product());
    return value;
  }
  function expression() {
    const value = sum();
    if (next() === '<' || next() === '==') return node(next(), take(), value, sum());
    return value;
  }
  function block() {
    const open = take('{');
    const children = [];
    while (next() && next() !== '}') children.push(statement());
    take('}');
    return node('block', open, ...children);
  }
  function statement() {
    const tok = take();
    switch (tok.word) {
      case 'let': case 'set': {
        const name = take();
        if (name.kind !== 'name') throw new ChalkError('SYNTAX', name, 'Choose a lowercase, non-keyword name.');
        take('=');
        const result = node(tok.word, tok, node('name', name), expression());
        take(';');
        return result;
      }
      case 'print': {
        const result = node('print', tok, expression());
        take(';');
        return result;
      }
      case 'if': {
        const test = expression();
        const yes = block();
        take('else');
        return node('if', tok, test, yes, block());
      }
      case 'repeat':
        return node('repeat', tok, expression(), block());
      default:
        throw new ChalkError('SYNTAX', tok, 'Start a statement with let, set, print, if or repeat.');
    }
  }
  const body = [];
  while (next()) body.push(statement());
  return node('program', tokens[0] || peek(), ...body);
}

function resolve(tree, known) {
  function visit(node, top = false) {
    const [first, second] = node.children;
    if (node.tag === 'let') {
      const name = first.token.word;
      if (!top) throw new ChalkError('NAME', node.token, 'Declare variables outside if and repeat blocks.');
      if (known.has(name)) throw new ChalkError('NAME', first.token, 'This name was already declared. Use set to update it.');
      visit(second);
      known.add(name);
    } else if (node.tag === 'name' && !known.has(node.token.word)) {
      throw new ChalkError('NAME', node.token, 'Declare this name with let before using it.');
    } else {
      for (const child of node.children) visit(child);
    }
  }
  for (const child of tree.children) visit(child, true);
}

function generate(root) {
  const code = [];
  let slots = 0;
  const emit = (node, op, arg = null) => {
    code.push({ token: node.token, op, arg });
    return code.length - 1;
  };
  function compile(node) {
    const [a, b, c] = node.children;
    switch (node.tag) {
      case 'integer':
        emit(node, 'PUSH', Number(node.token.word));
        break;
      case 'name':
        emit(node, 'LOAD', node.token.word);
        break;
      case 'let': case 'set':
        compile(b);
        emit(node, 'STORE', a.token.word);
        break;
      case 'print':
        compile(a);
        emit(node, 'PRINT');
        break;
      case 'if': {
        compile(a);
        const test = emit(node, 'JZ');
        compile(b);
        const skip = emit(node, 'JMP');
        code[test].arg = code.length;
        compile(c);
        code[skip].arg = code.length;
        break;
      }
      case 'repeat': {
        const slot = '$' + slots++;
        compile(a);
        emit(node, 'COUNT');
        emit(node, 'STORE', slot);
        const head = emit(node, 'LOAD', slot);
        const test = emit(node, 'JZ');
        compile(b);
        emit(node, 'LOAD', slot);
        emit(node, 'PUSH', 1);
        emit(node, 'SUB');
        emit(node, 'STORE', slot);
        emit(node, 'JMP', head);
        code[test].arg = code.length;
        break;
      }
      default:
        node.children.forEach(compile);
        if (ops[node.tag]) emit(node, ops[node.tag]);
    }
  }
  compile(root);
  emit(root, 'HALT');
  return code;
}

const arithmetic = {
  ADD: (a, b) => a + b,
  SUB: (a, b) => a - b,
  MUL: (a, b) => a * b,
  LT: (a, b) => Number(a < b),
  EQ: (a, b) => Number(a === b),
};

class Machine {
  constructor(code) {
    this.code = code;
    this.pc = 0;
    this.steps = 0;
    this.stack = [];
    this.memory = new Map();
    this.output = [];
    this.halted = false;
  }

  step() {
    const { pc, stack, memory } = this;
    const { token, op, arg } = this.code[pc];
    if (this.steps === limits.steps) {
      throw new ChalkError('STEPS', token, 'This program needs more than 10000 steps. Try smaller loop counts.');
    }
    this.steps++;
    let next = pc + 1;
    switch (op) {
      case 'HALT': this.halted = true; break;
      case 'PUSH': stack.push(arg); break;
      case 'LOAD': stack.push(memory.get(arg)); break;
      case 'STORE': memory.set(arg, stack.pop()); break;
      case 'JZ': if (stack.pop() === 0) next = arg; break;
      case 'JMP': next = arg; break;
      case 'COUNT':
        if (stack.at(-1) < 0 || stack.at(-1) > limits.count) {
          throw new ChalkError('COUNT', token, 'A repeat count must be between 0 and 1000.');
        }
        break;
      case 'NEG': stack.push(-stack.pop()); break;
      case 'PRINT': this.output.push(stack.pop()); break;
      default: {
        const value = arithmetic[op](stack.at(-2), stack.at(-1));
        if (Math.abs(value) > limits.value) {
          throw new ChalkError('RANGE', token, 'This operation produced a value outside −1000000 to 1000000.');
        }
        stack.splice(-2, 2, value);
      }
    }
    if (!this.halted) this.pc = next;
  }

  result() {
    return this.output.join('\n') || 'EMPTY';
  }
}

// This is also used for parity tests with the downloadable project.
export function run(source) {
  try {
    const vm = machineFor(source);
    while (!vm.halted) vm.step();
    return vm.result();
  } catch (err) {
    if (err instanceof ChalkError) return 'ERROR ' + err.stage;
    throw err;
  }
}


export function machineFor(source) {
  const tokens = [];
  scan(source, tokens);
  const tree = parse(tokens, source.length);
  resolve(tree, new Set());
  return new Machine(generate(tree));
}

const samples = [
  ['Staircase', `let step = 1;
let height = 0;
repeat 6 {
  set height = height + step;
  print height;
  set step = step + 1;
}`],
  ['Choose a branch', `let price = 11;
let units = 4;
if 40 < price * units {
  print price * units - 5;
} else {
  print price * units;
}`],
  ['Nested grid', `let x = 0;
let y = 0;
repeat 3 {
  set x = 0;
  repeat 4 {
    print y * 10 + x;
    set x = x + 1;
  }
  set y = y + 1;
}`],
  ['Lumen-8 lantern', `print 24;
print 60;
print 126;
print 129;
repeat 2 { print 165; }
print 129;
print 126;`],
  ['Negative values', `let t = -3;
repeat 7 {
  print t * t - 4;
  set t = t + 1;
}`],
  ['Find the name error', `let total = 5;
if 1 {
  print total;
} else {
  print totl;
}`],
  ['Find the range error', `let n = 10;
repeat 7 {
  print n;
  set n = n * 10;
}`],
];

const actions = {
  PUSH: 'Put this literal on top of the stack.',
  LOAD: 'Copy the named variable onto the stack.',
  STORE: 'Remove the top value and save it in this variable.',
  COUNT: 'Check the repeat count. Leave it on the stack.',
  ADD: 'Replace the top two values with their sum.',
  SUB: 'Subtract the top value from the one below it.',
  MUL: 'Replace the top two values with their product.',
  NEG: 'Reverse the sign of the top value.',
  LT: 'Is the lower value smaller than the top one? Push 1 for yes or 0 for no.',
  EQ: 'Replace the top two values with 1 if equal, 0 otherwise.',
  PRINT: 'Move the top value into the output buffer.',
  JZ: 'Remove the top value. Jump to the numbered line if it was zero.',
  JMP: 'Continue at the numbered line.',
  HALT: 'Finish and release the output buffer.',
};

function add(parent, tag, text, className) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (className) el.className = className;
  parent.append(el);
  return el;
}

function count(n, label) {
  return n + ' ' + label + (n === 1 ? '' : 's');
}

function instruction(row) {
  return row.op + (row.arg === null ? '' : ' ' + row.arg);
}

let draft = samples[0][1];

export function mount(root) {
  root.classList.add('course-lab', 'chalk');
  root.innerHTML = `
    <p>Write a Chalk program. Compile it to see how the same words become a tree and then a list of instructions. Everything runs here in your browser.</p>
    <div class="row">
      <label for="chalk-source">Source code</label>
      <div class="row">
        <select aria-label="Chalk example"></select>
        <button type="button" class="chalk-load">Load example</button>
      </div>
    </div>
    <textarea id="chalk-source" rows="9" spellcheck="false" autocapitalize="off" autocorrect="off"></textarea>
    <div class="row">
      <small class="chalk-size"></small>
      <a class="link" href="#guide">Language guide</a>
    </div>
    <div class="actions">
      <button type="button" class="btn chalk-build">Compile</button>
      <button type="button" class="btn chalk-run">Run</button>
      <button type="button" class="chalk-step">Step</button>
      <button type="button" class="chalk-back">Back one step</button>
      <button type="button" class="chalk-reset">Reset machine</button>
    </div>
    <p class="chalk-status" role="status"></p>
    <div class="actions chalk-tabs" role="group" aria-label="Compilation stage">
      <button type="button">Tokens</button>
      <button type="button">Tree</button>
      <button type="button">Bytecode</button>
    </div>
    <div class="chalk-panes">
      <div class="chalk-stage" tabindex="0"></div>
      <div class="chalk-state">
        <h3>Machine</h3>
        <p class="chalk-pc"></p>
        <p class="chalk-action"></p>
        <h3>Stack</h3>
        <div class="chalk-stack"></div>
        <h3>Variables</h3>
        <div class="chalk-memory"></div>
      </div>
    </div>
    <h3>Source location</h3>
    <p class="chalk-location"></p>
    <pre class="chalk-highlight" tabindex="0"></pre>
    <div class="row">
      <h3>Output</h3>
      <button class="chalk-copy" type="button">Copy output</button>
    </div>
    <pre class="chalk-output" tabindex="0"></pre>
    <div class="chalk-plot"></div>
    <small class="chalk-legend"></small>
    <section class="sheet chalk-console">
      <h2>Build a Lumen-8 cartridge</h2>
      <p>Send the same program through a second compiler backend. Each print scrolls one row of eight lights onto the display. Try the Lumen-8 lantern example. Can you change its center without changing the outline?</p>
      <p class="small">Use whole numbers from 0 to 255, including intermediate results, and fit your program into 128 instructions. The normal Chalk machine still accepts signed numbers.</p>
      <button type="button" class="btn chalk-emit">Build and test cartridge</button>
      <p class="chalk-check" role="status"></p>
      <div class="chalk-result" hidden>
        <div class="chalk-preview">
          <pre class="chalk-pixels" aria-label="Last eight printed rows in binary"></pre>
          <p>Each lit square contributes one bit. The leftmost bit is worth 128. Read the latest value at the bottom. The right half of the console stays dark.</p>
        </div>
        <div class="row">
          <h3>Generated Lumen-8 source</h3>
          <button type="button" class="chalk-save">Copy assembly</button>
        </div>
        <pre class="chalk-asm" tabindex="0"></pre>
        <p>Paste this in Lumen-8 source in the <a class="link" href="/courses/emulator#lab" target="_blank" rel="noopener">Console lab (new tab)</a> and choose Assemble and load. Press Frame to advance to a print. A long calculation may pause after 128 steps. Press Frame again to continue.</p>
      </div>
    </section>
    <details class="fold">
      <summary>Try these experiments</summary>
      <ol>
        <li>Compile the staircase. Select the <code>+</code> in the tree and find the matching source token.</li>
        <li>Open Bytecode and step past <code>COUNT</code>. Watch the private variable <code>$0</code> change as iterations finish.</li>
        <li>Replace <code>repeat 6</code> with <code>repeat 0</code>. What runs before the first jump? What reaches the output?</li>
        <li>Load the name error. Fix the misspelling and ask why the compiler checked a branch the machine never executes.</li>
      </ol>
    </details>`;
  const $ = (selector) => root.querySelector(selector);
  const source = $('#chalk-source');
  const stage = $('.chalk-stage');
  const status = $('.chalk-status');
  const tabs = [...root.querySelectorAll('.chalk-tabs button')];
  const output = $('.chalk-output');
  const select = $('select');
  const start = $('.chalk-run');
  const back = $('.chalk-back');
  const step = $('.chalk-step');
  const reset = $('.chalk-reset');
  const copy = $('.chalk-copy');
  samples.forEach(([title], i) => select.add(new Option(title, i)));
  source.value = draft;
  let current = 2;
  let tokens, tree, vm, failure, dirty;

  function location(tok, label) {
    const text = source.value;
    const pre = $('.chalk-highlight');
    pre.replaceChildren();
    if (!tok) {
      $('.chalk-location').textContent = label;
      pre.textContent = text;
      return;
    }
    const lines = text.slice(0, tok.i).split('\n');
    $('.chalk-location').textContent = label + ' · line ' + lines.length +
      ' · column ' + (lines.at(-1).length + 1) + ' · offset ' + tok.i;
    pre.append(text.slice(0, tok.i));
    const mark = add(pre, 'mark', tok.word || 'end');
    pre.append(text.slice(tok.i + tok.word.length));
    pre.scrollTop = mark.offsetTop - pre.clientHeight / 2;
  }

  function choice(parent, text, token, label) {
    const btn = add(parent, 'button', text);
    btn.type = 'button';
    btn.onclick = () => {
      stage.querySelectorAll('.chalk-picked').forEach((el) => el.classList.remove('chalk-picked'));
      btn.classList.add('chalk-picked');
      location(token, label);
    };
    return btn;
  }

  function drawTree(parent, node) {
    const el = add(parent, 'li');
    const leaf = node.tag === 'name' || node.tag === 'integer';
    choice(el, leaf ? node.token.word : node.tag, node.token, 'Tree · ' + node.tag);
    if (node.children.length) {
      const list = add(el, 'ul');
      for (const child of node.children) drawTree(list, child);
    }
  }

  function drawStage() {
    tabs.forEach((button, i) => {
      button.setAttribute('aria-pressed', String(i === current));
      button.disabled = dirty || (i === 1 && !tree) || (i === 2 && !vm);
    });
    stage.replaceChildren();
    if (dirty) {
      stage.textContent = 'Compile or run the edited program to refresh the stages.';
      return;
    }
    if (current === 0) {
      add(stage, 'small', count(tokens.length, 'token') + ' · select one to find its position.');
      const list = add(stage, 'div', undefined, 'chalk-tokens');
      for (const tok of tokens) {
        const btn = choice(list, tok.word, tok, 'Token · ' + tok.kind);
        add(btn, 'span', tok.kind);
      }
    } else if (current === 1) {
      add(stage, 'small', 'Each indentation shows a child. Select a node to find its source.');
      drawTree(add(stage, 'ul', undefined, 'chalk-tree'), tree);
    } else {
      add(stage, 'small', 'Line numbers start at zero. Select an instruction to see its origin.');
      const list = add(stage, 'div', undefined, 'chalk-code');
      vm.code.forEach((row, i) => {
        const btn = choice(list, i + '   ' + instruction(row), row.token, 'Bytecode · ' + i);
        if (i === vm.pc) btn.setAttribute('aria-current', 'step');
      });
    }
    stage.scrollTop = 0;
  }

  function drawState() {
    back.disabled = !vm?.steps;
    reset.disabled = !vm;
    step.disabled = !!failure;
    start.disabled = !!failure;
    start.textContent = vm?.halted ? 'Run again' : 'Run';
    copy.disabled = !!dirty || (!vm?.halted && !failure);
    const pc = $('.chalk-pc');
    const stack = $('.chalk-stack');
    const memory = $('.chalk-memory');
    stack.replaceChildren();
    memory.replaceChildren();
    if (vm) {
      const ins = vm.code[vm.pc];
      pc.textContent = count(vm.steps, 'step') + ' · ' + (vm.halted ? 'finished' : 'next ' + vm.pc + ' · ' + instruction(ins));
      $('.chalk-action').textContent = vm.halted ? 'Execution complete.' : actions[ins.op];
      if (current === 2) {
        const list = $('.chalk-code');
        list.querySelector('[aria-current]')?.removeAttribute('aria-current');
        const line = list.children[vm.pc];
        line.setAttribute('aria-current', 'step');
        stage.scrollTop = line.offsetTop - stage.clientHeight / 2;
      }
      if (vm.stack.length) {
        vm.stack.forEach((v, i) => add(stack, 'span', v + (i === vm.stack.length - 1 ? ' · top' : '')));
      } else stack.textContent = 'Empty';
      for (const [name, value] of vm.memory) add(memory, 'span', name + ' = ' + value);
      if (!vm.memory.size) memory.textContent = 'None stored';
    } else {
      pc.textContent = 'Waiting for bytecode';
      $('.chalk-action').textContent = '';
      stack.textContent = memory.textContent = '—';
    }
    location(failure?.token || vm?.code[vm.pc].token,
      failure ? 'Error' : vm ? (vm.halted ? 'Program start' : 'Next instruction') : 'Source');
    output.textContent = failure ? 'ERROR ' + failure.stage
      : vm?.halted ? vm.result() : vm?.output.join('\n') || 'No values yet';
    const plot = $('.chalk-plot');
    plot.replaceChildren();
    const values = !failure && vm ? vm.output.slice(-48) : [];
    const peak = Math.max(1, ...values.map(Math.abs));
    for (const value of values) {
      const bar = add(plot, 'span', undefined, value < 0 ? 'negative' : 'positive');
      bar.title = String(value);
      bar.style.height = (Math.abs(value) * 50 / peak) + '%';
    }
    plot.hidden = !values.length;
    plot.setAttribute('aria-hidden', 'true');
    $('.chalk-legend').textContent = !values.length ? '' :
      'Last ' + count(values.length, 'value') + ' · zero at the centre · scale ±' + peak +
      (vm.halted ? '' : ' · buffered until HALT');
  }

  function report(error) {
    if (!(error instanceof ChalkError)) throw error;
    failure = error;
    status.textContent = 'ERROR ' + error.stage + ' · ' + error.message;
  }

  const result = $('.chalk-result'), check = $('.chalk-check'), asm = $('.chalk-asm');
  function clearCartridge() {
    result.hidden = true;
    check.textContent = '';
    asm.textContent = '';
  }

  function build() {
    clearCartridge();
    dirty = false;
    tokens = [];
    tree = vm = failure = null;
    $('.chalk-size').textContent = sourceSize(source.value) + ' / 512 characters';
    try {
      scan(source.value, tokens);
      tree = parse(tokens, source.value.length);
      const names = new Set();
      resolve(tree, names);
      vm = new Machine(generate(tree));
      status.textContent = 'Compiled · ' + count(tokens.length, 'token') + ' · ' +
        count(names.size, 'declared name') + ' · ' + count(vm.code.length, 'instruction');
    } catch (error) {
      report(error);
      current = tree ? 1 : 0;
    }
    drawStage();
    drawState();
  }

  function advance(mode) {
    if (dirty || vm?.halted) build();
    if (!vm || failure) return;
    if (current !== 2) {
      current = 2;
      drawStage();
    }
    const target = mode === 'step' ? vm.steps + 1 : Infinity;
    try {
      while (!vm.halted && vm.steps < target) vm.step();
      status.textContent = vm.halted ? 'Finished. Output is ready.' : 'Paused before instruction ' + vm.pc + '.';
    } catch (error) {
      report(error);
    }
    drawState();
  }

  function rewind(target) {
    failure = null;
    vm = new Machine(vm.code);
    while (vm.steps < target && !vm.halted) vm.step();
    status.textContent = 'Paused before instruction ' + vm.pc + '.';
    drawState();
  }

  tabs.forEach((btn, i) => {
    btn.onclick = () => {
      current = i;
      drawStage();
      drawState();
    };
  });
  $('.chalk-load').onclick = () => {
    if (!samples.some(([, code]) => source.value === code) && !confirm('Replace your edits with this example?')) return;
    draft = source.value = samples[Number(select.value)][1];
    current = 2;
    build();
  };
  source.oninput = () => {
    clearCartridge();
    dirty = true;
    draft = source.value;
    $('.chalk-size').textContent = sourceSize(source.value) + ' / 512 characters';
    status.textContent = 'Source changed. Compile, run or step to begin.';
    vm = failure = null;
    drawStage();
    drawState();
  };
  $('.chalk-build').onclick = build;
  start.onclick = () => advance('run');
  step.onclick = () => advance('step');
  back.onclick = () => rewind(vm.steps - 1);
  reset.onclick = () => rewind(0);
  $('.chalk-emit').onclick = async () => {
    clearCartridge();
    check.textContent = 'Building…';
    const program = source.value;
    try {
      const { cartridge } = await import('./lumen.js');
      if (source.value !== program || !root.isConnected) return;
      const { source: text, rows, words, ram, count: n, ticks } = cartridge(machineFor(program));
      check.textContent = 'Both machines agree on ' + count(n, 'row') + ' · ' + words +
        ' of 128 words · ' + ram + ' data bytes · ' + count(ticks, 'CPU step');
      $('.chalk-pixels').textContent = rows.map(v =>
        v.toString(2).padStart(8, '0').replaceAll('0', '·').replaceAll('1', '■') +
          '  ' + String(v).padStart(3)).join('\n');
      asm.textContent = text;
      result.hidden = false;
    } catch (error) {
      check.textContent = error instanceof ChalkError ? 'Chalk error · ' + error.message : error.message;
    }
  };
  async function copyText(element, notice, name) {
    try {
      await navigator.clipboard.writeText(element.textContent);
      notice.textContent = name + ' copied.';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(element);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      notice.textContent = name + ' selected. Copy it with your device’s copy command.';
    }
  }
  copy.onclick = () => copyText(output, status, 'Output');
  $('.chalk-save').onclick = () => copyText(asm, check, 'Assembly');
  build();
}
