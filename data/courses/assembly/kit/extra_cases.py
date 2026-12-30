"""Generate offline practice for Learn Assembly. Only the Python 3.9+ standard library."""

import random


# Avoid the published examples, even when the spacing between numbers differs.
_SAMPLES = {
    1: (-3,),
    2: (15, 9, 2),
    3: (4, 7),
    4: (-2, 5),
    5: (7, -1),
    6: (138,),
    7: (173,),
    8: (-17,),
    9: (1951,),
    10: (145, 3),
    11: (-9,),
    12: (96, 2, 0),
    13: (16, 4, 0, 3, 0, 7),
    14: (11,),
    15: (176,),
    16: (16909060,),
    17: (4660, 255),
    18: (128, 64, 32, 16, 8, 4, 2, 1, 3, 3),
    19: (5, 12, -3, 165000, 20, 7, 3),
    20: (128, 64, 32, 16, 8, 4, 2, 1),
    21: (-15, 8),
    22: (60, 66, 165, 129, 165, 153, 66, 60),
    23: (-12, 19),
    24: (129, 31),
    25: (6, 5),
    26: (44547,),
    27: (3, 129, 49152, 65280),
    28: (3, 20739, 21251, 32261),
    29: (2, 43014, 46850),
    30: (4, 129, 16646, 33544, 58112),
}


def _number(rng, low, high, *landmarks):
    """Give important boundary values a chance even in wide ranges."""
    if rng.randrange(5) == 0:
        return rng.choice((low, high, *landmarks))
    return rng.randint(low, high)


def _signed(n, width):
    modulus = 1 << width
    n %= modulus
    return n - modulus if n >= modulus // 2 else n


def _word(rng):
    return _number(rng, -(1 << 31), (1 << 31) - 1, -1, 0, 1)


def _byte(rng):
    if rng.randrange(10) == 0:
        return rng.choice((0, 1, 85, 127, 128, 170, 254, 255))
    return rng.randrange(256)


def _picture(rng):
    """Include repeated and sparse rows as well as arbitrary images."""
    mode = rng.randrange(12)
    if mode == 0:
        return [rng.choice((0, 255, _byte(rng)))] * 8
    if mode == 1:
        return [1 << rng.randrange(8) for _ in range(8)]
    return [_byte(rng) for _ in range(8)]


def _lights(rng, height):
    """Vary brightness itself. Uniform random bytes favor half-lit pictures."""
    positions = range(8 * height)
    count = rng.randint(0, len(positions))
    rows = [0] * height
    for pixel in rng.sample(positions, count):
        y, x = divmod(pixel, 8)
        rows[y] |= 128 >> x
    return rows


def _registers(lesson, rng):
    if lesson == 1:
        p = _number(rng, -1000, 1000, -8, -7, -6, 0)
        return [p], [p + 7]
    if lesson == 2:
        start, finish, correction = [_number(rng, -10000, 10000, 0) for _ in range(3)]
        if rng.randrange(6) == 0:
            finish = start
        return [start, finish, correction], [finish - start + correction]
    if lesson == 3:
        white, blue = [_number(rng, 0, 100000, 1) for _ in range(2)]
        return [white, blue], [5 * white + 3 * blue]
    if lesson == 4:
        a, b = _word(rng), _word(rng)
        if rng.randrange(4) == 0:
            # Target the words immediately around an unsigned wrap.
            b = _signed(-a + rng.choice((-1, 0, 1)), 32)
        total = (a % (1 << 32)) + (b % (1 << 32))
        carry, low = divmod(total, 1 << 32)
        return [a, b], [_signed(low, 32), carry]

    # Mix legal points with coordinates just outside and far outside the sign.
    def coordinate():
        mode = rng.randrange(5)
        if mode < 2:
            return rng.randrange(8)
        if mode == 2:
            return rng.choice((-1, 8))
        return _word(rng)

    x, y = coordinate(), coordinate()
    return [x, y], [int(0 <= x < 8 and 0 <= y < 8)]


def _bits(lesson, rng):
    if lesson == 6:
        state = _byte(rng)
        updated = (state | 64) & ~2
        return [state], [updated ^ 8]
    if lesson == 7:
        packet = _byte(rng)
        return [packet], [packet // 64, packet // 8 % 8, packet % 8]
    if lesson == 8:
        measurement = _number(rng, -1000000, 1000000, -147233, -147232, -147231, 0)
        return [measurement], [measurement + 0x23F20]
    if lesson == 9:
        # Compose the report from a known movement and unrelated button bits.
        movement = _number(rng, -32, 31, -1, 0, 1)
        report = rng.randrange(64) * 1024 + (movement % 64) * 16 + rng.randrange(16)
        return [report], [movement]
    row, x = _byte(rng), rng.randrange(8)
    return [row, x], [row ^ (128 >> x)]


def _count(rng):
    """Most streams are easy to trace by hand. Occasionally fill the buffer."""
    mode = rng.randrange(20)
    if mode == 0:
        return 0
    if mode == 1:
        return 64
    return rng.randint(1, 9)


def _loops(lesson, rng):
    if lesson == 11:
        x = rng.randint(-2, 9) if rng.randrange(3) == 0 else _word(rng)
        return [x], [max(0, min(x, 7))]
    row = _byte(rng)
    if lesson == 12:
        x, command = rng.randrange(8), rng.randrange(3)
        pixels = list(f"{row:08b}")
        if command == 2:
            pixels[x] = "0" if pixels[x] == "1" else "1"
        else:
            pixels[x] = str(command)
        return [row, x, command], [int("".join(pixels), 2)]
    if lesson == 13:
        n = _count(rng)
        columns = [rng.randrange(8) for _ in range(n)]
        if n >= 2 and rng.randrange(3) == 0:
            columns[-1] = columns[0]
        result = row
        for x in columns:
            result ^= 128 >> x
        return [row, n, *columns], [result]
    if lesson == 14:
        return [row], [int(f"{row:08b}"[::-1], 2)]
    return [row], [bin(row).count("1")]


def _memory(lesson, rng):
    if lesson == 16:
        word = _word(rng)
        return [word], list(word.to_bytes(4, "little", signed=True))
    if lesson == 17:
        reading = _number(rng, 0, 65535, 255, 256, 32768)
        high = _number(rng, 0, 255, 127, 128)
        data = bytes((reading % 256, high))
        return [reading, high], [int.from_bytes(data, "little", signed=s) for s in (True, False)]
    if lesson == 18:
        rows = _picture(rng)
        x, y = rng.randrange(8), rng.randrange(8)
        return [*rows, x, y], [int(f"{rows[y]:08b}"[x])]
    if lesson == 19:
        n = rng.randint(1, 16)
        readings = [_word(rng) for _ in range(n)]
        k = _number(rng, 1, n)
        return [n, *readings, k], readings[-k:][::-1]
    rows = _picture(rng)
    return rows, rows[-1:] + rows[:-1]


def _routines(lesson, rng):
    if lesson == 21:
        a, b = [_number(rng, -1000000, 1000000, 0) for _ in range(2)]
        if rng.randrange(8) == 0:
            b = a
        return [a, b], [abs(a - b)]
    if lesson == 22:
        rows = _lights(rng, 8) if rng.randrange(2) else _picture(rng)
        return rows, [sum(bin(row).count("1") for row in rows)]
    if lesson == 23:
        adjustment = _number(rng, -32768, 32767, -1, 0, 1)
        count = _number(rng, 0, 65535, 1, 32768, 32769)
        return [adjustment, count], [adjustment * count]
    if lesson == 24:
        a, b = _lights(rng, 2)
        return [a, b], [bin(a).count("1") + bin(b).count("1"), 73]
    x, length = rng.randrange(8), rng.randint(1, 8)
    visible = range(x, min(8, x + length))
    return [x, length], [sum(128 >> column for column in visible)]


def _command(rng, op):
    y, x = rng.randrange(8), rng.randrange(8)
    if op in (1, 2):
        room = 8 - (x if op == 1 else y)
        length = rng.choice((room, min(room + 1, 8), rng.randint(1, 8), rng.randint(1, 8)))
        return op, y, x, length
    # Widen test coverage by leaving unused bits nonzero on writes and toggles.
    return op, y, x, _byte(rng)


def _paint(commands):
    """Compute the picture directly from coordinates before encoding any fields."""
    grid = [[0] * 8 for _ in range(8)]
    for op, y, x, value in commands:
        if op == 0:
            grid[y] = [int(bit) for bit in f"{value:08b}"]
        elif op == 1:
            for column in range(x, min(x + value, 8)):
                grid[y][column] = 1
        elif op == 2:
            for row in range(y, min(y + value, 8)):
                grid[row][x] = 1
        else:
            grid[y][x] = 1 - grid[y][x]
    return [int("".join(map(str, row)), 2) for row in grid]


def _encode(op, y, x, value):
    return op * 16384 + y * 2048 + x * 256 + value


def _drawing(lesson, rng):
    if lesson == 26:
        # The diagnostic decoder accepts all patterns, even invalid stroke lengths.
        word = _number(rng, 0, 65535, 255, 256, 2047, 2048, 16383, 16384)
        return [word], [word // 16384, word // 2048 % 8, word // 256 % 8, word % 256]

    allowed = {27: (0, 3), 28: (1,), 29: (2,), 30: (0, 1, 2, 3)}
    n = _count(rng)
    ops = rng.choices(allowed[lesson], k=n)
    if lesson == 30 and n >= 4:
        ops[:4] = rng.sample(range(4), 4)
    commands = [_command(rng, op) for op in ops]

    if n >= 2 and rng.randrange(3) == 0:
        # Deliberately cross lines, revisit a pixel, or paint over the same stroke.
        y, x = rng.randrange(8), rng.randrange(8)
        if lesson == 30:
            commands[-2:] = [(1, y, 0, x + 1), (2, 0, x, y + 1)]
        elif lesson == 27:
            commands[-2:] = [(rng.choice((0, 3)), y, x, _byte(rng)), (3, y, x, _byte(rng))]
        else:
            commands[-1] = commands[-2]

    rows = _paint(commands)
    return [n] + [_encode(*command) for command in commands], rows


def _input_text(lesson, values):
    tokens = list(map(str, values))
    if lesson == 18:
        return " ".join(tokens[:8]) + "\n" + " ".join(tokens[8:])
    if lesson == 19:
        return "\n".join([tokens[0], " ".join(tokens[1:-1]), tokens[-1]])
    if lesson >= 27 and len(tokens) > 1:
        return tokens[0] + "\n" + " ".join(tokens[1:])
    return " ".join(tokens)


def generate(lesson, seed):
    """Return one (input_text, expected_text) pair, with no trailing newlines."""
    if type(lesson) is not int or lesson not in _SAMPLES:
        raise ValueError("Choose an assembly lesson from 1 through 30.")
    rng = random.Random(seed)
    units = (_registers, _bits, _loops, _memory, _routines, _drawing)
    make_case = units[(lesson - 1) // 5]
    while True:
        values, answers = make_case(lesson, rng)
        if tuple(values) != _SAMPLES[lesson]:
            return _input_text(lesson, values), "\n".join(map(str, answers))
