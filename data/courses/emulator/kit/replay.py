"""Lesson 30 stdin adapter. Complete machine.py first."""
from machine import Machine

frames, budget = map(int, input().split())
machine = Machine(bytes.fromhex(input()))
buttons = list(map(int, input().split()))
for index, keys in enumerate(buttons, 1):
    status = machine.frame(keys, budget)
    if status != "WAIT":
        break

print(status, index, machine.pc, machine.a, machine.x, machine.c)
print(*machine.screen(), sep="\n")
