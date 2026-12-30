# One way to recover the missing listing. No input needed.
addi t0, zero, 4
addi a0, zero, 0
again:
    add a0, a0, t0
    addi t0, t0, -1
    bne t0, zero, again
addi a7, zero, 1
ecall
addi a7, zero, 10
ecall
