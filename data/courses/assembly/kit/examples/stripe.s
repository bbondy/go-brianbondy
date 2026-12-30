# Paint three LED rows with a shifting stripe. No input. Expect 48.
li t0, 256
li t1, 192
li t2, 3
paint:
    sb t1, 0(t0)
    srli t1, t1, 1
    addi t0, t0, 1
    addi t2, t2, -1
    bne t2, zero, paint
lbu a0, -1(t0)
li a7, 1
ecall
li a7, 10
ecall
