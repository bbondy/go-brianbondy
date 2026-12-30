"""Your console. Replace the three methods below as you work through the course."""


class Machine:
    def __init__(self, rom):
        self.rom = rom
        self.ram = bytearray(256)
        self.a = self.x = self.pc = self.c = 0
        self.stack = []

    def step(self, keys):
        """Perform one fetch and execute. Return RUN, WAIT, STOP or FAULT."""
        raise NotImplementedError("Start with a two-byte fetch and STOP")

    def frame(self, keys, budget):
        """Spend at most budget attempts. Return WAIT, STOP, FAULT or LIMIT."""
        raise NotImplementedError("Stop on the first non-RUN status")

    def screen(self):
        """Return eight strings, each 16 characters long, from RAM[240:256]."""
        raise NotImplementedError("Draw bits from left to right, high bit first")
