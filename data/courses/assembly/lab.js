// RV32I course interpreter. Learner source is data, never JavaScript.
const base = 4096;
const names = ('zero ra sp gp tp t0 t1 t2 s0 s1 a0 a1 a2 a3 a4 a5 a6 a7 ' +
  's2 s3 s4 s5 s6 s7 s8 s9 s10 s11 t3 t4 t5 t6').split(' ');
const regs = new Map([['fp', 8]]);
names.forEach((name, i) => regs.set(name, i).set('x' + i, i));
const forms = new Map();
for (const [format, list] of [
  ['rrr', 'add sub slt sltu and or xor sll srl sra'],
  ['rri', 'addi slti sltiu andi ori xori'],
  ['rrs', 'slli srli srai'],
  ['ru', 'lui auipc'],
  ['ra', 'lb lbu lh lhu lw sb sh sw jalr'],
  ['rrl', 'beq bne blt bge bltu bgeu'],
  ['rl', 'jal'],
  ['', 'ecall'],
]) {
  list.split(' ').forEach((op) => forms.set(op, format));
}
const widths = { lb: 1, lbu: 1, sb: 1, lh: 2, lhu: 2, sh: 2, lw: 4, sw: 4 };
const hex = (n, width = 8) => (n >>> 0).toString(16).padStart(width, '0');

function literal(token, min, max, decimal = false) {
  let value;
  if (/^[+-]?[0-9]+$/.test(token)) {
    value = Number(token);
  } else if (!decimal && /^[+-]?(0x[0-9a-fA-F]+|0b[01]+)$/.test(token)) {
    value = Number(token.replace(/^[+-]/, '')) * (token.startsWith('-') ? -1 : 1);
  } else {
    throw new Error('Expected an integer, got “' + token + '”.');
  }
  if (!(value >= min && value <= max)) {
    throw new Error(token + ' is outside ' + min + ' to ' + max + '.');
  }
  return value;
}

function expand(op, args) {
  if (op === 'li' && args.length === 2) {
    const [rd, token] = args;
    const value = literal(token, -2147483648, 4294967295) | 0;
    const low = (value << 20) >> 20;
    if (value === low) return [['addi', [rd, 'zero', String(low)]]];
    const parts = [['lui', [rd, String((value - low) >>> 12)]]];
    if (low) parts.push(['addi', [rd, rd, String(low)]]);
    return parts;
  }
  if (op === 'mv' && args.length === 2) return [['addi', [...args, '0']]];
  if (op === 'j' && args.length === 1) return [['jal', ['zero', ...args]]];
  if (op === 'ret' && !args.length) return [['jalr', ['zero', '0(ra)']]];
  if (op === 'nop' && !args.length) return [['addi', ['zero', 'zero', '0']]];
  return [[op, args]];
}

function reg(token) {
  if (!regs.has(token)) throw new Error('Unknown register “' + token + '”.');
  return regs.get(token);
}

function decode(op, args, labels, end) {
  const format = forms.get(op);
  if (format == null) throw new Error('Unsupported instruction or syntax “' + op + '”. See the guide.');
  if (format.length !== args.length) {
    throw new Error(op + ' expects ' + format.length + ' comma-separated operands.');
  }
  return args.flatMap((token, i) => {
    switch (format[i]) {
      case 'r': return reg(token);
      case 'i': return literal(token, -2048, 2047);
      case 's': return literal(token, 0, 31);
      case 'u': return literal(token, 0, 1048575);
      case 'l':
        if (!labels.has(token)) throw new Error('Unknown label “' + token + '”.');
        if (labels.get(token) >= end) throw new Error('Target label needs an instruction.');
        return labels.get(token);
      case 'a': {
        const m = /^([^()\s]+)\(([a-z0-9]+)\)$/.exec(token);
        if (!m) throw new Error('Use offset(register), for example 0(t0).');
        return [reg(m[2]), literal(m[1], -2048, 2047)];
      }
    }
  });
}

function assemble(source) {
  if (source.length > 65536) throw new Error('Keep the source under 65,536 characters.');
  const labels = new Map();
  const program = [];
  let line = 0;
  try {
    for (let text of source.split(/\r\n?|\n/)) {
      line++;
      text = text.split('#', 1)[0].trim();
      const mark = text.indexOf(':');
      if (mark >= 0) {
        const label = text.slice(0, mark).trim();
        if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(label)) throw new Error('Invalid label “' + label + '”.');
        if (labels.has(label)) throw new Error('Duplicate label “' + label + '”.');
        labels.set(label, base + 4 * program.length);
        text = text.slice(mark + 1).trim();
      }
      if (!text) continue;
      const op = text.split(/\s+/, 1)[0];
      const tail = text.slice(op.length).trim();
      const operands = tail ? tail.split(',').map((s) => s.trim()) : [];
      for (const [name, args] of expand(op, operands)) {
        program.push({ line, op: name, args, text: (name + ' ' + args.join(', ')).trim() });
      }
      if (program.length > 1024) throw new Error('Program exceeds 1,024 expanded instructions.');
    }
    for (const ins of program) {
      line = ins.line;
      ins.args = decode(ins.op, ins.args, labels, base + 4 * program.length);
    }
  } catch (error) {
    throw new Error('Line ' + line + ' · ' + error.message);
  }
  if (!program.length) throw new Error('Enter at least one instruction.');
  return program;
}

function alu(op, a, b) {
  switch (op) {
    case 'add': case 'addi': return a + b;
    case 'sub': return a - b;
    case 'slt': case 'slti': return Number(a < b);
    case 'sltu': case 'sltiu': return Number((a >>> 0) < (b >>> 0));
    case 'or': case 'ori': return a | b;
    case 'and': case 'andi': return a & b;
    case 'xor': case 'xori': return a ^ b;
    case 'sll': case 'slli': return a << b;
    case 'srl': case 'srli': return a >>> b;
    case 'sra': case 'srai': return a >> b;
    default: throw new Error('Unknown arithmetic operation ' + op);
  }
}

function branch(op, a, b) {
  switch (op) {
    case 'beq': return a === b;
    case 'bne': return a !== b;
    case 'blt': return a < b;
    case 'bge': return a >= b;
    case 'bltu': return (a >>> 0) < (b >>> 0);
    case 'bgeu': return (a >>> 0) >= (b >>> 0);
  }
}

class Machine {
  constructor(program, input) {
    this.program = program;
    this.words = input.trim() ? input.trim().split(/\s+/) : [];
    this.consumed = 0;
    this.output = [];
    this.reg = new Int32Array(32);
    this.reg[2] = base;
    this.mem = new Uint8Array(base);
    this.pc = base;
    this.steps = 0;
    this.exit = false;
    this.pausedAt = null;
  }

  get current() {
    return this.program[(this.pc - base) / 4];
  }

  step() {
    this.pausedAt = null;
    if (!this.current) throw new Error('PC ' + this.pc + ' has no instruction. Exit with a7 = 10 and ecall.');
    if (this.steps >= 100000) throw new Error('Stopped after 100,000 instructions. Check your loops.');
    const { op, args, line } = this.current;
    const [r, left, right] = args;
    const reg = this.reg;
    let next = this.pc + 4;
    this.lastWrite = null;
    this.access = null;
    const write = (index, value) => {
      if (!index) return;
      reg[index] = value;
      this.lastWrite = index;
    };
    const fail = (reason) => {
      throw new Error('Line ' + line + ' (PC ' + this.pc + ') · ' + reason);
    };

    if (op === 'ecall') {
      switch (reg[17]) {
        case 5:
          if (this.consumed === this.words.length) fail('Read past the end of the input.');
          try {
            write(10, literal(this.words[this.consumed], -2147483648, 2147483647, true));
          } catch (error) {
            fail(error.message);
          }
          this.consumed++;
          break;
        case 1: this.output.push(reg[10]); break;
        case 10: this.exit = true; break;
        default: fail('Use service 5 (read), 1 (print) or 10 (exit) in a7.');
      }
    } else if (forms.get(op) === 'rrl') {
      if (branch(op, reg[r], reg[left])) next = right;
    } else if (op === 'jal' || op === 'jalr') {
      next = op === 'jal' ? left : ((reg[left] + right) & ~1) >>> 0;
      if (next % 4) fail('Jump target ' + next + ' must be a multiple of 4.');
      write(r, this.pc + 4);
    } else if (op === 'lui' || op === 'auipc') {
      write(r, (left << 12) + (op === 'auipc' ? this.pc : 0));
    } else if (widths[op]) {
      const addr = (reg[left] + right) >>> 0;
      const width = widths[op];
      if (addr + width > base) fail('Access at ' + addr + ' exceeds data bytes 0 to 4095.');
      if (addr % width) fail('Address ' + addr + ' must be a multiple of ' + width + '.');
      this.access = { addr, width };
      if (op.startsWith('s')) {
        for (let i = 0; i < width; i++) this.mem[addr + i] = reg[r] >>> (8 * i);
      } else {
        let value = 0;
        for (let i = 0; i < width; i++) value |= this.mem[addr + i] << (8 * i);
        const shift = 32 - 8 * width;
        write(r, op.endsWith('u') ? value : (value << shift) >> shift);
      }
    } else {
      write(r, alu(op, reg[left], forms.get(op) === 'rrr' ? reg[right] : right));
    }
    this.pc = next;
    this.steps++;
  }

  runToLine(line) {
    // A single li can expand to two instructions with the same source line.
    const index = this.program.findIndex((instruction) => instruction.line === line);
    if (index === -1) throw new Error('Choose a line with an instruction or clear the stop line.');
    const target = base + 4 * index;
    if (this.pausedAt === target) this.step();
    while (!this.exit && this.pc !== target) this.step();
    if (!this.exit) this.pausedAt = target;
  }

  finish() {
    while (!this.exit) this.step();
    return this.output.join('\n');
  }
}

export function run(source, input) {
  return new Machine(assemble(source), input).finish();
}

const demos = [
  {
    title: 'Read and double',
    input: '21',
    code: `li a7, 5         # read an integer into a0
ecall
add a0, a0, a0   # add it to itself
li a7, 1         # print a0 on a line
ecall
li a7, 10        # stop
ecall`,
  },
  {
    title: 'A countdown loop',
    input: '5',
    code: `li a7, 5
ecall             # try a small positive integer
li a7, 1
again:
    ecall
    addi a0, a0, -1
    blt zero, a0, again
li a7, 10
ecall`,
  },
  {
    title: 'Watch four bytes',
    input: '',
    code: `li t0, 0x1234abcd
sw t0, 256(zero)  # address 256 holds cd
li a7, 1
lbu a0, 256(zero)
ecall
lb a0, 256(zero)
ecall
li a7, 10
ecall`,
  },
  {
    title: 'Draw a diamond',
    input: '',
    code: `# Fill pairs of rows from the outside in.
li t0, 256
li t1, 263
li t2, 16
li t3, 8
pair:
    or a0, t2, t3
    sb a0, 0(t0)
    sb a0, 0(t1)
    slli t2, t2, 1
    srli t3, t3, 1
    addi t0, t0, 1
    addi t1, t1, -1
    blt t0, t1, pair
li a7, 10
ecall`,
  },
];

// Keep a draft per lesson in this tab, in memory only.
const drafts = new Map();

export function mount(root, lesson, check) {
  root.classList.add('course-lab', 'rv');
  root.innerHTML = `
    <h2>RV32I debugger</h2>
    <p>Edit a program and its decimal input here. <strong>Step</strong> executes one instruction.
    <strong>Run</strong> continues to the end or the next stop line. Edits restart the machine.
    Keep a copy of your work before reloading the page.</p>
    <div class="rv-edit">
      <div>
        <div class="row">
          <label for="rv-source">Assembly</label>
          <button type="button" class="copy-source">Copy source</button>
        </div>
        <textarea id="rv-source" rows="13" maxlength="65536" spellcheck="false" autocorrect="off" autocapitalize="off" wrap="off"></textarea>
        <div class="row">
          <label for="rv-input">Input</label>
          <button class="rv-original-input" type="button">Restore sample input</button>
        </div>
        <textarea id="rv-input" rows="2" maxlength="65536" spellcheck="false"></textarea>
      </div>
      <div>
        <div class="row">
          <label for="rv-output">Output</label>
          <button type="button" class="copy-output">Copy output</button>
        </div>
        <textarea id="rv-output" rows="4" readonly spellcheck="false" placeholder="Service 1 prints here"></textarea>
        <div class="rv-io">Set <code>a7</code>, then issue <code>ecall</code>.</div>
        <dl>
          <dt>5</dt><dd>Read into <code>a0</code></dd>
          <dt>1</dt><dd>Print <code>a0</code></dd>
          <dt>10</dt><dd>Exit</dd>
        </dl>
        <div class="rv-load"></div>
      </div>
    </div>
    <div class="actions">
      <button class="btn rv-step" type="button">Step</button>
      <button class="rv-back" type="button">Back one step</button>
      <button class="btn rv-run" type="button">Run</button>
      <button class="rv-reset" type="button">Reset machine</button>
    </div>
    <div class="actions rv-tests"></div>
    <p class="rv-status" role="status"></p>
    <div class="rv-debug">
      <div class="rv-next"></div>
      <div class="actions">
        <label for="rv-stop">Stop before source line</label>
        <input type="number" id="rv-stop" min="1" step="1" placeholder="Optional">
        <button class="rv-cursor" type="button">Use cursor line</button>
      </div>
      <small>Enter a number or place the cursor on an instruction and choose Use cursor line.
      Run again to continue through a loop. Clear the number to run without stopping.</small>
    </div>
    <div class="row">
      <h3>Registers</h3>
      <select aria-label="Register display">
        <option value="signed">Signed decimal</option>
        <option value="unsigned">Unsigned decimal</option>
        <option value="hex">Hexadecimal</option>
      </select>
    </div>
    <div class="rv-registers"></div>
    <p class="rv-bits"></p>
    <div class="rv-watch">
      <div>
        <h3>Memory</h3>
        <div class="row">
          <label for="rv-addr">Byte address</label>
          <input type="number" id="rv-addr" min="0" max="4095" step="1" value="256">
          <button class="rv-stack" type="button">Stack</button>
          <button class="rv-frame" type="button">Display</button>
        </div>
        <label><input type="checkbox" class="rv-follow" checked> Follow loads and stores</label>
        <div class="table"><table><thead><tr><th>Address</th><th>+0</th><th>+1</th><th>+2</th><th>+3</th></tr></thead><tbody></tbody></table></div>
        <small>Bytes in hexadecimal. Highlighted cells show the most recent access when stepping.</small>
      </div>
      <div>
        <h3>LED display</h3>
        <div class="rv-led" role="img"></div>
        <small>Bytes 256–263 run top to bottom. The high bit lights the leftmost pixel.</small>
      </div>
    </div>`;
  const $ = (s) => root.querySelector(s);
  const source = $('#rv-source');
  const input = $('#rv-input');
  const output = $('#rv-output');
  const status = $('.rv-status');
  const format = $('.rv-registers').previousElementSibling.querySelector('select');
  const stop = $('#rv-stop');
  const addr = $('#rv-addr');
  const runButton = $('.rv-run');
  const original = lesson
    ? { code: lesson.starter, input: lesson.sample.input, title: 'Lesson starter' }
    : demos[0];
  const key = lesson?.number ?? 'lab';
  const draft = drafts.get(key) || original;
  source.value = draft.code;
  input.value = draft.input;
  let machine;
  let watched = 10;
  let changed = false;
  let checkButton;

  function button(parent, label, action) {
    const el = document.createElement('button');
    el.type = 'button';
    el.textContent = label;
    el.onclick = action;
    parent.append(el);
    return el;
  }

  const cells = names.map((name, i) => {
    const cell = button($('.rv-registers'), '', () => {
      watched = i;
      showRegisters();
    });
    cell.title = name + ' · x' + i;
    return cell;
  });
  const pixels = Array.from({ length: 64 }, () => {
    const dot = document.createElement('span');
    $('.rv-led').append(dot);
    return dot;
  });

  function showRegisters() {
    const reg = machine?.reg;
    cells.forEach((cell, i) => {
      const value = reg ? reg[i] : (i === 2 ? base : 0);
      const text = format.value === 'hex' ? hex(value)
        : format.value === 'unsigned' ? String(value >>> 0) : String(value);
      cell.textContent = names[i] + ' ' + text;
      cell.classList.toggle('rv-updated', machine?.lastWrite === i);
      cell.setAttribute('aria-pressed', i === watched ? 'true' : 'false');
    });
    const value = reg ? reg[watched] : (watched === 2 ? base : 0);
    const bits = (value >>> 0).toString(2).padStart(32, '0').match(/..../g).join(' ');
    $('.rv-bits').textContent = names[watched] + ' (x' + watched + ') · 0x' + hex(value) + ' · ' + bits;
  }

  function showMemory() {
    const chosen = Math.min(4095, Math.max(0, Math.trunc(Number(addr.value) || 0)));
    const first = Math.min(4080, chosen - (chosen % 4));
    const recent = machine?.access;
    const body = $('tbody');
    body.replaceChildren();
    for (let r = first; r < first + 16; r += 4) {
      const row = body.insertRow();
      row.insertCell().textContent = r;
      for (let a = r; a < r + 4; a++) {
        const cell = row.insertCell();
        cell.textContent = hex(machine?.mem[a] ?? 0, 2);
        cell.classList.toggle('rv-updated', !!recent && a >= recent.addr && a < recent.addr + recent.width);
      }
    }
    const rows = [];
    for (let y = 0; y < 8; y++) {
      const value = machine?.mem[256 + y] ?? 0;
      rows.push(value);
      for (let x = 0; x < 8; x++) {
        pixels[y * 8 + x].classList.toggle('rv-on', !!(value & (128 >>> x)));
      }
    }
    $('.rv-led').setAttribute('aria-label', 'Display row values from top to bottom: ' + rows.join(', '));
  }

  function draw() {
    const current = machine?.current;
    const next = $('.rv-next');
    next.textContent = machine
      ? machine.steps + (machine.steps === 1 ? ' step' : ' steps') +
        ' · Inputs read ' + machine.consumed + '/' + machine.words.length
      : 'Ready to assemble';
    if (machine && !machine.exit && current) {
      next.textContent += '\nNext · PC ' + machine.pc + ' · line ' + current.line + '\n' + current.text;
    } else if (machine?.exit) {
      next.textContent += '\nFinished';
    }
    output.value = machine?.output.join('\n') || '';
    $('.rv-back').disabled = !machine?.steps;
    if (machine?.access && $('.rv-follow').checked) addr.value = machine.access.addr;
    showRegisters();
    showMemory();
  }

  function reset() {
    machine = null;
    changed = true;
    drafts.set(key, { code: source.value, input: input.value });
    status.textContent = '';
    runButton.textContent = 'Run';
    draw();
  }

  function execute(mode) {
    try {
      if (mode === 'back') {
        const target = machine.steps - 1;
        machine = new Machine(machine.program, input.value);
        while (machine.steps < target) machine.step();
      } else {
        if (!machine || machine.exit) machine = new Machine(assemble(source.value), input.value);
        if (mode === 'step') machine.step();
        else if (stop.value) machine.runToLine(Number(stop.value));
        else machine.finish();
      }
      status.textContent = machine.exit
        ? 'Program finished.'
        : mode === 'run' ? 'Paused at your stop line.' : 'Paused. Inspect the next instruction below.';
      if (lesson && machine.exit && input.value.trim() === lesson.sample.input.trim()) {
        status.textContent = machine.output.join('\n') === lesson.sample.output
          ? 'Sample matches. Try the checker cases next.'
          : 'Sample differs. Compare the output with the expected lines in the lesson.';
      }
      runButton.textContent = machine.exit ? 'Run again' : 'Run';
    } catch (error) {
      status.textContent = error.message;
    }
    draw();
  }

  if (check && lesson) {
    checkButton = button($('.rv-tests'), 'Run all checks', async () => {
      checkButton.disabled = true;
      changed = false;
      status.textContent = 'Checking each input…';
      try {
        const program = assemble(source.value);
        const result = await check((text) => new Machine(program, text).finish());
        if (!changed) status.textContent = result;
      } catch (error) {
        if (!changed) status.textContent = error.message;
      } finally {
        checkButton.disabled = false;
      }
    });
  } else {
    $('.rv-tests').remove();
  }

  const load = $('.rv-load');
  if (lesson) {
    button(load, 'Restore starter', () => {
      if (source.value !== original.code && !confirm('Replace your edits with the lesson starter?')) return;
      source.value = original.code;
      input.value = original.input;
      reset();
    });
  } else {
    const choices = document.createElement('select');
    choices.setAttribute('aria-label', 'Demo program');
    demos.forEach((demo, i) => choices.add(new Option(demo.title, i)));
    load.append(choices);
    button(load, 'Load demo', () => {
      const demo = demos[Number(choices.value)];
      if (!demos.some((d) => d.code === source.value) && !confirm('Replace your edits with this demo?')) return;
      input.value = demo.input;
      source.value = demo.code;
      reset();
    });
    $('.rv-original-input').remove();
  }
  if (lesson) {
    $('.rv-original-input').onclick = () => {
      input.value = original.input;
      reset();
    };
  }
  function copy(field) {
    return async () => {
      try {
        await navigator.clipboard.writeText(field.value);
        status.textContent = 'Copied.';
      } catch {
        field.select();
        status.textContent = 'Selected. Use your device’s copy command.';
      }
    };
  }
  $('.copy-source').onclick = copy(source);
  $('.copy-output').onclick = copy(output);
  $('.rv-reset').onclick = reset;
  $('.rv-step').onclick = () => execute('step');
  $('.rv-back').onclick = () => execute('back');
  $('.rv-cursor').onclick = () => {
    stop.value = source.value.slice(0, source.selectionStart).split('\n').length;
    status.textContent = 'Run will pause before line ' + stop.value + '.';
  };
  runButton.onclick = () => execute('run');
  source.oninput = input.oninput = reset;
  format.onchange = showRegisters;
  addr.oninput = showMemory;
  $('.rv-stack').onclick = () => {
    addr.value = Math.min(base - 16, Math.max(0, machine?.reg[2] ?? base));
    showMemory();
  };
  $('.rv-frame').onclick = () => {
    addr.value = 256;
    showMemory();
  };
  draw();
}
