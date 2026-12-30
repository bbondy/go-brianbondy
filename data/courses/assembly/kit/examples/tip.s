# Combine two table totals and remove a duplicate item.
# No input. Expect 24.
addi t0, zero, 17
addi t1, zero, 11
add a0, t0, t1
addi a0, a0, -4
li a7, 1
ecall
li a7, 10
ecall
