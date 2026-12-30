// Lumen-8 reference interpreter. State advances only when step() is called.
// Export the transition function for cartridge tests independently of the UI.
const names = new Map([
  [0x00, 'STOP'], [0x01, 'LDI'], [0x02, 'LDX'], [0x03, 'LDA'], [0x04, 'STA'],
  [0x05, 'LDA_X'], [0x06, 'STA_X'], [0x07, 'TAX'], [0x08, 'TXA'],
  [0x10, 'ADD'], [0x11, 'SUB'], [0x12, 'XOR'], [0x13, 'AND'], [0x14, 'OR'],
  [0x15, 'SHL'], [0x16, 'SHR'], [0x17, 'ADDM'], [0x20, 'JMP'], [0x21, 'JZ'],
  [0x22, 'JNZ'], [0x23, 'JC'], [0x24, 'CALL'], [0x25, 'RET'], [0x30, 'KEY'],
  [0x31, 'WAIT'], [0x32, 'PLOT'], [0x33, 'CLEAR'],
]);
const hex = (n) => n.toString(16).toUpperCase().padStart(2, '0');
const mnemonic = (op, k) => {
  const name = names.get(op);
  if (!name) return 'UNKNOWN';
  return name + ([1, 2, 3, 4, 5, 6, 16, 17, 18, 19, 20, 23, 32, 33, 34, 35, 36].includes(op)
    ? ' ' + hex(k) : '');
};

export function parse(text) {
  const words = text.trim().split(/\s+/);
  if (words.length > 128) throw new Error('A cartridge holds at most 128 words.');
  const bytes = [];
  words.forEach((word, i) => {
    if (!/^[0-9A-Fa-f]{4}$/.test(word)) throw new Error('Word ' + (i + 1) + ' needs four hex digits.');
    const v = parseInt(word, 16);
    bytes.push(v >> 8, v & 255);
  });
  return new Uint8Array(bytes);
}

export function reset() {
  return { a: 0, x: 0, c: 0, pc: 0, ram: new Uint8Array(256), stack: [], status: 'RUN' };
}

export function step(cpu, rom, keys) {
  if (cpu.pc % 2 || cpu.pc >= rom.length - 1) {
    cpu.status = 'FAULT';
    return;
  }
  const op = rom[cpu.pc], k = rom[cpu.pc + 1];
  const { ram, a, x, stack } = cpu;
  cpu.pc = (cpu.pc + 2) & 255;
  cpu.status = 'RUN';
  switch (op) {
    case 0x00: cpu.status = 'STOP'; break;
    case 0x01: cpu.a = k; break;
    case 0x02: cpu.x = k; break;
    case 0x03: cpu.a = ram[k]; break;
    case 0x04: ram[k] = a; break;
    case 0x05: cpu.a = ram[(x + k) & 255]; break;
    case 0x06: ram[(x + k) & 255] = a; break;
    case 0x07: cpu.x = a; break;
    case 0x08: cpu.a = x; break;
    case 0x10:
    case 0x17: {
      const sum = a + (op === 16 ? k : ram[k]);
      cpu.a = sum & 255;
      cpu.c = sum >> 8;
      break;
    }
    case 0x11: cpu.c = +(a >= k); cpu.a = (a - k) & 255; break;
    case 0x12: cpu.a ^= k; break;
    case 0x13: cpu.a &= k; break;
    case 0x14: cpu.a |= k; break;
    case 0x15: cpu.a = (a << 1) & 255; cpu.c = a >> 7; break;
    case 0x16: cpu.a = a >> 1; cpu.c = a & 1; break;
    case 0x20: cpu.pc = k; break;
    case 0x21: if (!a) cpu.pc = k; break;
    case 0x22: if (a) cpu.pc = k; break;
    case 0x23: if (cpu.c) cpu.pc = k; break;
    case 0x24:
      if (stack.length === 8) cpu.status = 'FAULT';
      else { stack.push(cpu.pc); cpu.pc = k; }
      break;
    case 0x25:
      if (!stack.length) cpu.status = 'FAULT';
      else cpu.pc = stack.pop();
      break;
    case 0x30: cpu.a = keys; break;
    case 0x31: cpu.status = 'WAIT'; break;
    case 0x32: {
      const addr = 240 | ((x & 7) << 1) | ((a & 8) >> 3);
      const bit = 0x80 >> (a & 7);
      cpu.c = +(!!(ram[addr] & bit));
      ram[addr] ^= bit;
      break;
    }
    case 0x33: ram.fill(0, 240); break;
    default: cpu.status = 'FAULT';
  }
}

const presets = {
  'Beacon': '0107 0400 0109 0401 3000 1303 1101 211A 1101 2222 0300 1001 201E 0300 1101 130F 0400 3300 0207 0300 3200 0302 0700 0301 3200 2344 0800 1107 215C 0302 1001 0402 3100 2008 3200 0100 0402 0301 1005 130F 0401 0303 1001 0403 3100 2008 0000',
  'Sweep': '0203 3300 0300 3200 1001 130F 0400 3100 2002',
  'Overflow': '01FE 1003 2308 0000 04F0 0000',
  'Mirror pixels': '0101 0202 3200 120F 3200 3100 2000',
  'Nested calls': '0102 2406 0000 240C 1001 2500 1500 2500',
};

export function mount(root) {
  root.classList.add('lumen');
  root.innerHTML = `
    <p>Catch the falling light with the bottom pixel. Choose a direction and advance one frame, or press Play. Each catch moves the next light five columns to the right. The edges wrap. A miss stops the console.</p>
    <div class="l8-console sheet">
      <div>
        <div class="row"><h2>Lumen-8</h2><span class="eyebrow" data-status></span></div>
        <canvas width="512" height="256" tabindex="0" aria-label="Console display. Use left and right arrows while focused."></canvas>
        <div class="l8-pad" role="group" aria-label="Direction held for the next frame">
          <button data-key="1" aria-pressed="false">← Left</button>
          <button data-key="0" aria-pressed="true">Still</button>
          <button data-key="2" aria-pressed="false">Right →</button>
        </div>
        <p class="small">Tap a direction to hold it. Choose Still to release it. You can also focus the screen and hold an arrow key.</p>
        <p data-score></p>
      </div>
      <div>
        <h3>Controls</h3>
        <div class="actions">
          <button class="btn" data-play>Play</button>
          <button data-frame>Frame</button>
          <button data-step>Step</button>
          <button data-back>Undo step</button>
          <button data-reset>Reset</button>
        </div>
        <label>Frames per second
          <select data-rate><option>1</option><option selected>3</option><option>6</option><option>12</option></select>
        </label>
        <div class="l8-registers"></div>
        <div data-stack class="small"></div>
        <p role="status" data-note></p>
      </div>
    </div>
    <section class="reading"><h2>Inspect the next instruction</h2>
      <p>PC, operands and memory are hexadecimal. Click an address below to pause before executing that instruction. Step once to cross a breakpoint. Undo keeps the last 256 steps, including memory changes.</p>
    </section>
    <div class="l8-inspect">
      <div>
        <div class="row"><h3>Cartridge</h3><button data-clear>Clear breakpoint</button></div>
        <div data-rom></div>
      </div>
      <div>
        <label>Memory page <select data-page></select></label>
        <div data-ram></div>
        <p class="small">Page F0 holds the display, two bytes per row. A highlighted byte changed in the last instruction.</p>
        <h3>Recent instructions</h3>
        <pre data-trace></pre>
      </div>
    </div>
    <section class="sheet">
      <h2>Load a cartridge</h2>
      <p>Each word holds a two-digit opcode and a two-digit operand. Edit a preset, paste the words produced by the kit assembler, or try <code>0104 0203 3200 0000</code>. Loading resets the console.</p>
      <label>Preset<select data-presets></select></label>
      <label>Program words<textarea spellcheck="false" rows="5" data-source></textarea></label>
      <button class="btn" data-load>Load program</button>
      <p data-error role="alert"></p>
    </section>`;
  const el = (selector) => root.querySelector(selector);
  const canvas = el('canvas'), ctx = canvas.getContext('2d');
  const source = el('[data-source]'), romList = el('[data-rom]');
  const rate = el('[data-rate]'), page = el('[data-page]');
  const preset = el('[data-presets]');
  let cpu, rom, keys = 0, frame = 0, breakpoint = null;
  let history = [], timer = null, lastKey = 0, isGame;
  for (let i = 0; i < 256; i += 16) page.add(new Option(hex(i) + ' – ' + hex(i + 15), i));
  for (const name of Object.keys(presets)) preset.add(new Option(name, name));

  function screen() {
    const style = getComputedStyle(root);
    ctx.fillStyle = style.getPropertyValue('--bg-color').trim();
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const off = style.getPropertyValue('--accent-soft').trim();
    const on = style.getPropertyValue('--accent-color').trim();
    const lit = [];
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 16; x++) {
        const bit = cpu.ram[240 + y * 2 + (x >> 3)] & (128 >> (x % 8));
        if (bit) lit.push(x + ',' + y);
        ctx.fillStyle = bit ? on : off;
        ctx.fillRect(x * 32 + 2, y * 32 + 2, 28, 28);
      }
    }
    canvas.setAttribute('aria-label', 'Lit pixels (column,row) ' + (lit.join(' and ') || 'none') + '. Use arrow keys to move.');
  }

  function draw() {
    screen();
    const last = history.at(-1)?.cpu;
    el('[data-back]').disabled = !last;
    el('[data-play]').textContent = timer ? 'Pause' : 'Play';
    el('[data-status]').textContent = 'Frame ' + frame + ' · ' + cpu.status;
    el('[data-score]').textContent = isGame ? 'Catches · ' + cpu.ram[3] : '';
    el('.l8-registers').innerHTML = ['pc', 'a', 'x', 'c'].map((key) =>
      `<div><small>${key.toUpperCase()}</small><strong>${hex(cpu[key])}</strong>${cpu[key]}</div>`).join('');
    el('[data-stack]').textContent = 'Return addresses · ' + (cpu.stack.map(hex).join(' → ') || 'empty');
    el('[data-trace]').textContent = history.slice(-6).map(({cpu: s}) =>
      hex(s.pc) + '  ' + (s.pc % 2 || s.pc >= rom.length ? 'bad fetch' : mnemonic(rom[s.pc], rom[s.pc + 1]))).join('\n') || 'No instructions yet';
    for (const row of romList.children) {
      const addr = Number(row.dataset.addr);
      row.setAttribute('aria-pressed', String(addr === breakpoint));
      row.classList.toggle('l8-here', addr === cpu.pc);
      if (addr === cpu.pc && (row.offsetTop < romList.scrollTop ||
        row.offsetTop + row.offsetHeight > romList.scrollTop + romList.clientHeight)) {
        romList.scrollTop = row.offsetTop - romList.clientHeight / 2;
      }
    }
    const start = Number(page.value);
    el('[data-ram]').innerHTML = Array.from(cpu.ram.slice(start, start + 16), (v, i) =>
      `<div class="${last && last.ram[start + i] !== v ? 'l8-here' : ''}"><small>${hex(start + i)}</small>${hex(v)}</div>`).join('');
  }

  function pause() {
    clearInterval(timer);
    timer = null;
    el('[data-play]').textContent = 'Play';
  }

  function direction(k) {
    keys = k;
    for (const btn of root.querySelectorAll('[data-key]')) {
      btn.setAttribute('aria-pressed', String(+btn.dataset.key === k));
    }
  }

  function boot() {
    pause();
    history = [];
    cpu = reset();
    frame = 0;
    lastKey = 0;
    direction(0);
    el('[data-note]').textContent = 'Ready. Play the program or step through it.';
    draw();
  }

  function load() {
    pause();
    try {
      rom = parse(source.value);
    } catch (error) {
      el('[data-error]').textContent = error.message + ' The previous program is still loaded.';
      return;
    }
    el('[data-error]').textContent = '';
    isGame = source.value.trim() === presets.Beacon;
    breakpoint = null;
    romList.replaceChildren();
    for (let i = 0; i < rom.length; i += 2) {
      const row = document.createElement('button');
      row.type = 'button';
      row.dataset.addr = i;
      row.textContent = hex(i) + '  ' + hex(rom[i]) + hex(rom[i + 1]) + '  ' + mnemonic(rom[i], rom[i + 1]);
      row.onclick = () => {
        breakpoint = breakpoint === i ? null : i;
        draw();
      };
      romList.append(row);
    }
    boot();
  }

  function advance(single) {
    const note = el('[data-note]');
    if (cpu.status === 'STOP' || cpu.status === 'FAULT') {
      pause();
      note.textContent = 'Reset or undo a step to continue.';
      return;
    }
    note.textContent = '';
    for (let attempts = 0; attempts < (single ? 1 : 128); attempts++) {
      if (!single && cpu.pc === breakpoint) {
        pause();
        note.textContent = 'Breakpoint at ' + hex(cpu.pc) + '. Step once to continue.';
        break;
      }
      history.push({ cpu: { ...cpu, ram: cpu.ram.slice(), stack: [...cpu.stack] }, frame, lastKey });
      if (history.length > 256) history.shift();
      if (!frame || cpu.status === 'WAIT') {
        frame++;
        lastKey = keys;
      }
      step(cpu, rom, lastKey);
      if (cpu.status === 'WAIT') break;
      if (cpu.status !== 'RUN') {
        pause();
        note.textContent = cpu.status === 'FAULT' ?
          'Fault. Check the last fetch, opcode and stack bounds.' :
          isGame ? 'Missed the light! Press Reset to try again.' : 'Program stopped.';
        break;
      }
      if (attempts === 127) {
        pause();
        note.textContent = 'Paused after 128 steps without WAIT. Check your loop or continue stepping.';
      }
    }
    draw();
  }

  function play() {
    timer = setInterval(() => advance(false), 1000 / +rate.value);
    advance(false);
  }

  const observe = new MutationObserver(screen);
  observe.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-palette'] });
  el('[data-play]').onclick = () => timer ? pause() : play();
  el('[data-step]').onclick = () => { pause(); advance(true); };
  el('[data-frame]').onclick = () => { pause(); advance(false); };
  el('[data-reset]').onclick = boot;
  el('[data-clear]').onclick = () => { breakpoint = null; draw(); };
  el('[data-back]').onclick = () => {
    pause();
    if (!history.length) return;
    ({ cpu, frame, lastKey } = history.pop());
    el('[data-note]').textContent = 'Rewound one instruction.';
    draw();
  };
  el('[data-load]').onclick = load;
  preset.onchange = () => {
    source.value = presets[preset.value];
    load();
  };
  rate.onchange = () => {
    if (!timer) return;
    pause();
    play();
  };
  page.onchange = draw;
  for (const btn of root.querySelectorAll('[data-key]')) btn.onclick = () => direction(+btn.dataset.key);
  canvas.onkeydown = (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      direction(event.key === 'ArrowLeft' ? 1 : 2);
    }
  };
  canvas.onkeyup = (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') direction(0);
  };
  canvas.onblur = () => direction(0);
  preset.onchange();
  const hidden = () => { if (document.hidden) pause(); };
  document.addEventListener('visibilitychange', hidden);
  return () => {
    pause();
    observe.disconnect();
    document.removeEventListener('visibilitychange', hidden);
  };
}
