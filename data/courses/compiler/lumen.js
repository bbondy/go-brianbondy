// A second backend for canonical Chalk bytecode. Variables and each live
// stack position own a byte. At every statement boundary the stack is empty.
import { assemble, parse, reset, step } from '../emulator/lab.js';

function emit(code) {
  const slots = new Map();
  for (const { op, arg } of code) {
    if (op === 'STORE' && !slots.has(arg)) slots.set(arg, slots.size);
  }
  const lines = [];
  let depth = 0, peak = 0, words = 0, prints = false;
  function put(...instructions) {
    words += instructions.length;
    lines.push(...instructions.map(s => '  ' + s));
  }

  code.forEach(({ op, arg }, i) => {
    const next = slots.size + depth, top = next - 1, prev = next - 2;
    const done = 'done' + i;
    lines.push('b' + i + ': # ' + op + (arg === null ? '' : ' ' + arg) + '   depth ' + depth);
    switch (op) {
      case 'PUSH':
        if (arg > 255) throw new Error('Literal ' + arg + ' needs more than one byte. Use numbers from 0 to 255 throughout.');
        put('LDI ' + arg, 'STA ' + next);
        depth++;
        break;
      case 'LOAD': put('LDA ' + slots.get(arg), 'STA ' + next); depth++; break;
      case 'STORE': put('LDA ' + top, 'STA ' + slots.get(arg)); depth--; break;
      case 'COUNT': break; // Every byte is already a valid repeat count.
      case 'JZ': put('LDA ' + top, 'JZ b' + arg); depth--; break;
      case 'JMP': put('JMP b' + arg); break;
      case 'PRINT': put('LDA ' + top, 'CALL draw'); prints = true; depth--; break;
      case 'ADD': put('LDA ' + prev, 'ADDM ' + top, 'STA ' + prev); depth--; break;
      case 'NEG': put('LDA ' + top, 'XOR 255', 'ADD 1', 'STA ' + top); break;
      case 'SUB':
        put('LDA ' + top, 'XOR 255', 'ADD 1', 'ADDM ' + prev, 'STA ' + prev);
        depth--;
        break;
      case 'EQ':
      case 'LT':
        // 255 - left + right sets carry precisely when left < right.
        put('LDA ' + prev, 'XOR 255', 'ADDM ' + top);
        if (op === 'EQ') put('ADD 1'); // zero iff the two bytes were equal
        put((op === 'LT' ? 'JC ' : 'JZ ') + 'yes' + i, 'LDI 0', 'JMP ' + done);
        lines.push('yes' + i + ':');
        put('LDI 1');
        lines.push(done + ':');
        put('STA ' + prev);
        depth--;
        break;
      case 'MUL':
        // The right slot is dead after this operation. Reuse it as a counter.
        put('LDX 0');
        lines.push('mul' + i + ':');
        put('LDA ' + top, 'JZ ' + done, 'SUB 1', 'STA ' + top,
          'TXA', 'ADDM ' + prev, 'TAX', 'JMP mul' + i);
        lines.push(done + ':');
        put('TXA', 'STA ' + prev);
        depth--;
        break;
      case 'HALT': put('STOP'); break;
      default: throw new Error('Unknown operation ' + op);
    }
    peak = Math.max(peak, depth);
  });
  if (prints) {
    lines.push('draw: # Scroll the left half up and append one row.');
    put('TAX');
    for (let row = 0; row < 7; row++) put('LDA ' + (242 + 2 * row), 'STA ' + (240 + 2 * row));
    put('TXA', 'STA 254', 'WAIT', 'RET');
  }
  if (words > 128) throw new Error('This needs ' + words + ' words. The cartridge holds 128. Try reusing a loop or shortening an expression.');
  const variables = [...slots].map(([name, address]) => name + ' at ' + address);
  const source = ['# Variables (decimal) · ' + (variables.join(', ') || 'none'),
    '# Stack starts at ' + slots.size, ...lines].join('\n');
  return { source, words, ram: slots.size + peak };
}

// Run the actual cartridge. Only the last eight rows are retained in video RAM.
// The host uses WAIT as a sampling point and checks every output, even old rows.
export function cartridge(vm) {
  const result = emit(vm.code);
  while (!vm.halted) {
    const pc = vm.pc;
    vm.step();
    const value = vm.stack.at(-1);
    if (value < 0 || value > 255) {
      throw new Error('Bytecode ' + pc + ' produces ' + value + '. Keep intermediate values from 0 to 255 for this target.');
    }
  }
  const cpu = reset(), rom = parse(assemble(result.source));
  let count = 0;
  for (let ticks = 1; ticks <= 4000000; ticks++) {
    step(cpu, rom, 0);
    if (cpu.status === 'WAIT') {
      if (cpu.ram[254] !== vm.output[count++]) throw new Error('The machines disagree on row ' + count + '.');
    } else if (cpu.status === 'STOP') {
      if (count !== vm.output.length) throw new Error('The machines printed different numbers of rows.');
      const rows = Array.from({length: 8}, (_, i) => cpu.ram[240 + 2 * i]);
      return { ...result, rows, count, ticks };
    } else if (cpu.status === 'FAULT') throw new Error('Cartridge fault at byte ' + cpu.pc + '.');
  }
  throw new Error('The cartridge needs more than four million CPU steps. Try a smaller multiplier or loop count.');
}
