"""Generated exercises for practice.py. Contains worked reference logic.

All programs are small and deterministic for a given seed. Branches can
intentionally fault or loop. No learner code is imported by these models.
"""
from collections import Counter
import random


def fields(*items):
    return " ".join(map(str, items))


def words(program):
    return " ".join(f"{op:02X}{k:02X}" for op, k in program)


def picture(ram):
    bits = "".join(f"{b:08b}" for b in ram[240:])
    pixels = bits.translate(str.maketrans("01", ".#"))
    return "\n".join(pixels[i:i+16] for i in range(0, 128, 16))


class Console:
    """Word-oriented test model with a fetch histogram and stack high-water mark."""

    def __init__(self, program):
        self.program = program
        self.a = self.x = self.c = self.pc = self.peak = self.attempts = 0
        self.ram = [0] * 256
        self.stack = []
        self.visits = Counter()

    def plot(self):
        bank, bit = divmod(self.a % 16, 8)
        address = 240 + 2 * (self.x % 8) + bank
        mask = 1 << (7 - bit)
        self.c = int(bool(self.ram[address] & mask))
        self.ram[address] ^= mask
        return address

    def execute(self, op, k, keys=0):
        self.pc = (self.pc + 2) % 256
        if op == 0:
            return "STOP"
        if op == 1:
            self.a = k
        elif op == 2:
            self.x = k
        elif op in (3, 4, 5, 6):
            address = (k + (self.x if op >= 5 else 0)) % 256
            if op % 2:
                self.a = self.ram[address]
            else:
                self.ram[address] = self.a
        elif op == 7:
            self.x = self.a
        elif op == 8:
            self.a = self.x
        elif op in (16, 17, 23):
            # Subtraction can use the same adder if we supply 256 - k.
            term = k if op == 16 else 256 - k if op == 17 else self.ram[k]
            self.c, self.a = divmod(self.a + term, 256)
        elif op == 18:
            self.a ^= k
        elif op == 19:
            self.a &= k
        elif op == 20:
            self.a |= k
        elif op == 21:
            self.c, self.a = divmod(self.a * 2, 256)
        elif op == 22:
            self.a, self.c = divmod(self.a, 2)
        elif op in (32, 33, 34, 35):
            if (True, self.a == 0, self.a != 0, self.c == 1)[op - 32]:
                self.pc = k
        elif op == 36:
            if len(self.stack) == 8:
                return "FAULT"
            self.stack.append(self.pc)
            self.peak = max(self.peak, len(self.stack))
            self.pc = k
        elif op == 37:
            if not self.stack:
                return "FAULT"
            self.pc = self.stack.pop()
        elif op == 48:
            self.a = keys
        elif op == 49:
            return "WAIT"
        elif op == 50:
            self.plot()
        elif op == 51:
            self.ram[240:] = [0] * 16
        else:
            return "FAULT"
        return "RUN"

    def advance(self, budget, keys=0):
        for _ in range(budget):
            self.attempts += 1
            i, remainder = divmod(self.pc, 2)
            if remainder or i >= len(self.program):
                return "FAULT"
            self.visits[self.pc] += 1
            status = self.execute(*self.program[i], keys)
            if status != "RUN":
                return status
        return "LIMIT"


def generate(lesson, seed):
    # Keep the small domains and scripted examples distinct from the walkthroughs.
    samples = {
        1: "250 15", 2: "A7", 3: "42 3", 4: "16 255", 16: "14 0 1 221C",
        17: "20\n0103 1101 2202 0000", 19: "20\n0103 1101 2202 0000",
        20: "12\n2404 0000 2408 2500 2500", 21: "0\n1 1 3 0 2",
        27: "60\n16 1 33", 28: "000000220",
    }
    while True:
        test = make_case(lesson, seed)
        if test[0] != samples.get(lesson):
            return test
        seed += 1


def make_case(lesson, seed):
    r = random.Random(seed)
    pick = r.choice
    integer = r.randint

    def byte():
        return pick((0, 1, 7, 8, 127, 128, 254, 255)) if r.random() < 0.25 else r.randrange(256)

    def ops(options, length):
        return [(pick(options), byte()) for _ in range(length)]

    def control(options, size):
        program = ops(options, size)
        for i, (op, k) in enumerate(program):
            if 32 <= op <= 36 and r.random() < 0.84:
                program[i] = op, 2 * r.randrange(size)
        return program

    cpu = Console([])
    if lesson == 1:
        a = byte()
        delta = pick([integer(-1000000, 1000000), integer(-4, 4) * 256 - a + integer(-1, 1)])
        return fields(a, delta), str((a + delta) & 255)

    if lesson == 2:
        n = r.randrange(256)
        return f"{n:02X}", fields(n, n >> 4, n & 15)

    if lesson == 3:
        n, bit = r.randrange(256), r.randrange(8)
        return fields(n, bit), fields((n >> bit) & 1, n ^ (1 << bit))

    if lesson == 4:
        op, k = byte(), byte()
        return fields(op, k), f"{256 * op + k:04X}"

    if lesson == 5:
        names = {0: "STOP", 1: "LDI", 4: "STA", 32: "JMP"}
        rom = ops([*names, r.randrange(256), 255], integer(3, 22))
        return words(rom), "\n".join(
            f"{i * 2:02X} {names.get(op, '?')} {k:02X}" for i, (op, k) in enumerate(rom))

    if lesson == 6:
        n = 128 if seed % 6 == 0 else integer(2, 17)
        rom = [f"{r.randrange(65536):04X}" for _ in range(n)]
        pc = pick([2 * (n - 1), 2 * r.randrange(n), (2 * n) % 256, byte(), 1])
        ok = pc % 2 == 0 and pc < n * 2
        return fields(pc) + "\n" + fields(*rom), (
            fields(rom[pc // 2], (pc + 2) % 256) if ok else fields("FAULT", pc))

    if lesson == 7:
        size = 128 if seed % 10 == 0 else integer(1, 18)
        rom = ops([1, 2, 7, 8], size - 1)
        rom.insert(size - 1 if size == 128 else r.randrange(size), (0, byte()))
        cpu.program = rom
        cpu.advance(size)
        return words(rom), fields(cpu.a, cpu.x, cpu.pc)

    if lesson == 8:
        start = byte()
        rom = ops([16, 17], integer(2, 12))
        rom.insert(0, pick([(16, (-start) % 256), (17, start), (17, byte())]))
        rows, value = [], start
        for op, k in rom:
            result = value + (k if op == 16 else -k)
            value = result % 256
            rows.append(fields(value, int(result >= (256 if op == 16 else 0))))
        return fields(start) + "\n" + words(rom), "\n".join(rows)

    if lesson == 9:
        cpu.a, cpu.c = byte(), r.randrange(2)
        start = fields(cpu.a, cpu.c)
        rom = ops(range(18, 23), integer(1, 15))
        for ins in rom:
            cpu.execute(*ins)
        return start + "\n" + words(rom), fields(cpu.a, cpu.c)

    if lesson == 10:
        size = 128 if seed % 12 == 0 else integer(2, 20)
        rom = ops([1, 2, 7, 8, *range(16, 23)], size)
        if size < 128 and seed % 3:
            rom[r.randrange(size)] = (0 if seed % 3 == 1 else 255, byte())
        budget = pick([size, size+1, integer(1, size+2)])
        cpu.program = rom
        status = cpu.advance(budget)
        return f"{budget}\n{words(rom)}", fields(status, cpu.pc, cpu.a, cpu.x, cpu.c)

    if lesson in (11, 12, 13):
        p, value, x = byte(), byte(), byte()
        if lesson == 11:
            rom = [(1, value), (4, p), (1, byte()), (4, byte()), (3, p)]
            choices = [1, 3, 4]
        elif lesson == 12:
            offset = (p - x) % 256
            rom = [(1, value), (2, x), (6, offset), (1, byte()), (2, 1), (5, (p-1) % 256)]
            choices = [1, 2, 5, 6]
        else:
            rom = [(1, value), (4, p), (16, byte()), (23, p)]
            choices = [1, 4, 16, 23]
        for _ in range(integer(0, 10)):
            rom.append((pick(choices), pick([p, byte()])))
        carries = 0
        for op, k in rom:
            cpu.execute(op, k)
            if op in (16, 23):
                carries += cpu.c
        if lesson == 13:
            return words(rom), fields(cpu.a, cpu.c, carries)
        result = [cpu.a] if lesson == 11 else [cpu.a, cpu.x]
        return f"{p}\n{words(rom)}", fields(*result, cpu.ram[p])

    if lesson in (14, 15):
        n = integer(3, 20)
        rows = [str(n)]
        results = []
        for j in range(n):
            if lesson == 14:
                addr = pick([byte(), integer(240, 255), integer(240, 255)])
                cpu.ram[addr] = byte()
                rows.append(fields(addr, cpu.ram[addr]))
            else:
                if j == 2:
                    cpu.a = (cpu.a + 16) % 256
                    cpu.x = (cpu.x + 8) % 256
                else:
                    cpu.a, cpu.x = byte(), byte()
                rows.append(fields(cpu.a, cpu.x))
                addr = cpu.plot()
                results.append(fields(addr, cpu.ram[addr], cpu.c))
        return "\n".join(rows), picture(cpu.ram) if lesson == 14 else "\n".join(results)

    if lesson == 16:
        cpu.pc, cpu.a, cpu.c = pick([254, 2 * r.randrange(128)]), pick([0, byte()]), r.randrange(2)
        op = integer(32, 35), byte()
        text = fields(cpu.pc, cpu.a, cpu.c, words([op]))
        cpu.execute(*op)
        return text, str(cpu.pc)

    if lesson in (17, 19, 20):
        if lesson == 20:
            rom = control([32, 36, 36, 37, 0], integer(2, 12))
            if seed % 4 == 0:
                rom = [(36, 4), (0, byte()), (36, 8), (37, byte()), (37, byte())]
        elif seed % 3 == 0:
            # Repeated visits, sometimes ending exactly on a budget boundary.
            rom = [(1, integer(1, 20)), (17, pick([1, 1, 2])), (34, 2), (0, byte())]
        else:
            rom = control([0, 1, 1, 17, 32, 33, 34], integer(3, 14))
        budget = integer(1, 48)
        cpu.program = rom
        result = cpu.advance(budget)
        if lesson == 17:
            expected = fields(result, cpu.attempts, cpu.pc, cpu.a)
        elif lesson == 19:
            hottest = min(cpu.visits, key=lambda p: (-cpu.visits[p], p))
            expected = fields(hottest, cpu.visits[hottest], len(cpu.visits))
        else:
            expected = fields(result, cpu.pc, len(cpu.stack), cpu.peak)
        return f"{budget}\n{words(rom)}", expected

    if lesson == 18:
        n = integer(1, 24)
        rows, output = [str(n)], []
        for i in range(n):
            pc = 2 * r.randrange(128)
            op = 36 if seed % 6 == 0 or (i == 0 and seed % 4) else pick([36, 36, 37])
            k = byte()
            rows.append(fields(pc, words([(op, k)])))
            if not output or not output[-1].startswith("FAULT"):
                cpu.pc = pc
                status = cpu.execute(op, k)
                output.append(fields(status, cpu.pc, len(cpu.stack)))
        return "\n".join(rows), "\n".join(output)

    if lesson == 21:
        start = r.randrange(16)
        masks = [r.randrange(4) for _ in range(integer(4, 35))]
        pos = start
        history = []
        for mask in masks:
            pos = (pos + (0, -1, 1, 0)[mask]) % 16
            history.append(pos)
        return f"{start}\n{fields(*masks)}", fields(*history)

    if lesson in (22, 30):
        masks = [r.randrange(4) for _ in range(integer(1, 18))]
        if lesson == 22:
            rom = [(48, byte()), (16, byte()), (49, byte()), (32, 0)]
            if seed % 2:
                rom = control([0, 16, 16, 32, 48, 49, 49], integer(3, 15))
        elif seed % 5 == 0:
            # An animation that reads input and moves through the framebuffer.
            rom = [(48, 0), (23, 0), (4, 0), (2, byte()), (50, 0), (49, 0), (32, 0)]
        elif seed % 5 == 1:
            # Indexed aliases and one subroutine. Save an accumulator before drawing.
            rom = [(1, byte()), (2, byte()), (6, 245), (36, 12), (49, 0),
                   (32, 0), (5, 245), (50, 0), (37, 0)]
        elif seed % 5 == 2:
            rom = [(1, byte()), (16, byte()), (35, 10), (4, 240), (32, 12),
                   (4, 254), (49, 0), (0, byte())]
        else:
            choices = [*range(9), *range(16, 24), *range(32, 38), *range(48, 52), 255]
            rom = control(choices, integer(5, 24))
        budget = integer(1, 30)
        cpu.program = rom
        for frame, mask in enumerate(masks, 1):
            result = cpu.advance(budget, mask)
            if result != "WAIT":
                break
        data = f"{len(masks)} {budget}\n{words(rom)}\n{fields(*masks)}"
        expected = fields(result, frame, cpu.pc, cpu.a)
        if lesson == 30:
            expected += f" {cpu.x} {cpu.c}\n" + picture(cpu.ram)
        return data, expected

    if lesson == 23:
        n = integer(3, 20)
        positions = r.sample(range(n), integer(1, min(n, 6)))
        labels = {i: name for i, name in zip(positions, ["nova", "ink", "path", "draw", "end", "fall"])}
        names = {0: "STOP", 49: "WAIT", 1: "LDI", 32: "JMP", 33: "JZ"}
        lines, rom = [], []
        for i in range(n):
            if i in labels:
                lines.append(labels[i] + ":")
            op = pick(list(names))
            k, source = 0, names[op]
            if op == 1:
                k = byte()
                source += " " + str(k)
            elif op in (32, 33):
                dest = pick(positions)
                k = 2 * dest
                source += " " + labels[dest]
            lines.append(source)
            rom.append((op, k))
        return "\n".join([str(len(lines)), *lines]), words(rom)

    if lesson == 24:
        original = [[byte(), byte(), byte(), r.randrange(2)] for _ in range(integer(2, 12))]
        other = [row[:] for row in original]
        if seed % 4 == 0:
            del other[r.randrange(len(other)):]
            if r.randrange(2):
                original, other = other, original
        elif seed % 4 != 1:
            for _ in range(integer(1, 4)):
                row = pick(other)
                row[r.randrange(4)] ^= 1
        data = fields(len(original), len(other)) + "\n" + "\n".join(fields(*row) for row in original + other)
        for i, (a, b) in enumerate(zip(original, other), 1):
            for name, left, right in zip(["PC", "A", "X", "C"], a, b):
                if left != right:
                    return data, fields(i, name)
        if len(original) == len(other):
            return data, "SAME"
        return data, fields(min(len(original), len(other)) + 1, "END")

    if lesson == 25:
        p = byte()
        script = [("SET", byte()), ("STORE", p), ("SAVE", 0), ("SET", byte()), ("STORE", p)]
        for _ in range(integer(2, 14)):
            cmd = pick(["SET", "STORE", "LOAD", "SAVE", "RESTORE"])
            if cmd == "RESTORE":
                arg = pick([n for key, n in script if key == "SAVE"])
            elif cmd == "SAVE":
                arg = r.randrange(2)
            else:
                arg = pick([p, byte()]) if cmd != "SET" else byte()
            script.append((cmd, arg))
        slots, ram, a = {}, {}, 0
        for cmd, arg in script:
            if cmd == "SET":
                a = arg
            elif cmd == "LOAD":
                a = ram.get(arg, 0)
            elif cmd == "STORE":
                ram[arg] = a
            elif cmd == "SAVE":
                slots[arg] = (a, dict(ram))
            else:
                a, memory = slots[arg]
                ram = dict(memory)
        lines = [fields(len(script), p)] + [fields(*pair) for pair in script]
        return "\n".join(lines), fields(a, ram.get(p, 0))

    if lesson == 26:
        n = 128 if seed % 30 == 0 else integer(3, 20)
        rom = control([0, 1, 1, 32, 33, 33, 255], n)
        if n == 128:
            rom = ops([1], n)
            rom[0] = (33, 255)
        reached, pending, bad = set(), [0], set()
        while pending:
            pc = pending.pop()
            if pc in reached or pc in bad:
                continue
            if pc % 2 or pc >= 2 * n or rom[pc // 2][0] not in (0, 1, 32, 33):
                bad.add(pc)
                continue
            reached.add(pc)
            op, k = rom[pc // 2]
            if op in (1, 33):
                pending.append((pc + 2) % 256)
            if op in (32, 33):
                pending.append(k)
        return words(rom), fields(len(reached), len(bad))

    if lesson == 27:
        rate = integer(1, 240)
        times = [pick([0, 1, 16, 17, 10000, integer(0, 9999)]) for _ in range(integer(3, 17))]
        total = previous = 0
        lines = []
        for interval in times:
            total += interval
            frames, credit = divmod(total * rate, 1000)
            lines.append(fields(frames - previous, credit))
            previous = frames
        return f"{rate}\n{fields(*times)}", "\n".join(lines)

    if lesson == 28:
        digits = []
        # Make a prefix of successful rounds so longer runs are common.
        for i in range(integer(0, 7)):
            moves = 2 if i == 0 else 5
            block = [2] * moves + [pick([0, 3]) for _ in range(8 - moves)]
            r.shuffle(block)
            digits.extend(block)
        digits += [r.randrange(4) for _ in range(integer(1, 21))]
        if seed % 11 == 0:
            digits = [2] * integer(1, 7)
        column, score, status = 7, 0, "WAIT"
        for i, key in enumerate(digits, 1):
            column = (column + (key == 2) - (key == 1)) % 16
            if i % 8 == 0:
                if column != (9 + score * 5) % 16:
                    status = "STOP"
                    break
                score += 1
        return "".join(map(str, digits)), fields(status, i, score, column)

    if lesson == 29:
        n = integer(3, 9)
        lines, expected = [str(n)], []
        for i in range(n):
            budget = integer(1, 30)
            rom = control([0, 1, 16, 35, 36, 36, 37, 255], integer(2, 12))
            if i == 0:
                rom = [(1, byte()), (16, byte()), (35, 8), (37, byte()), (0, byte())]
            m = Console(rom)
            status = m.advance(budget)
            lines.append(fields(budget, words(rom)))
            expected.append(fields(status, m.pc, m.a, m.c, len(m.stack)))
        return "\n".join(lines), "\n".join(expected)

    raise ValueError("Choose an emulator lesson from 1 through 30.")
