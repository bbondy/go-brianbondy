"""Fill in these five stages as you complete Write a Compiler.

Keep the interfaces below. No stdin or print calls are needed in this file.
The command-line driver and test harness call these functions directly.
"""

KEYWORDS = {"let", "set", "print", "if", "else", "repeat"}


def is_name(word):
    """Used only on an already scanned spelling."""
    return "a" <= word[0] <= "z" and word not in KEYWORDS


def scan(source):
    """Lessons 1–5. Return a list of (spelling, start_offset) tuples.

    Raise ValueError("LEX") for any illegal character or oversized numeral.
    """
    raise NotImplementedError("Add scan from lesson 5 to pipeline.py.")


class Parser:
    """Lessons 6–13. Store one position for all the grammar methods."""

    def __init__(self, tokens):
        self.words = [word for word, offset in tokens] + ["<end>"]
        self.pos = 0

    def peek(self):
        return self.words[self.pos]

    def take(self, expected=None):
        word = self.peek()
        if word == "<end>" or (expected is not None and word != expected):
            raise ValueError("SYNTAX")
        self.pos += 1
        return word

    def expression(self):
        """Return one tree, leaving the next delimiter for the caller."""
        raise NotImplementedError("Add expression methods from lesson 10.")

    def program(self):
        """Return a list of statements. Raise ValueError('SYNTAX') on failure."""
        raise NotImplementedError("Add statement and block methods from lesson 13.")


def resolve(program):
    """Lessons 14–15. Raise ValueError('NAME') or return normally."""
    raise NotImplementedError("Add resolve from lesson 15.")


OPS = {"+": "ADD", "-": "SUB", "*": "MUL", "<": "LT", "==": "EQ", "neg": "NEG"}


def generate(program):
    """Lessons 16–20. Return a list of instruction strings ending in HALT."""
    raise NotImplementedError("Add generate from lesson 20.")


def execute(code):
    """Lessons 21–25. Accept compiler-generated instruction strings.

    Return one string with newlines between results, or "EMPTY".
    Use ValueError("RANGE"), ValueError("COUNT") or ValueError("STEPS").
    """
    raise NotImplementedError("Add execute from lesson 25.")
