# A train crosses two platforms. Each stop adds one fare.
# No input. Expect 4102. Inspect how the fare changes the layout.
li t0, 2
li a0, 6
stop:
    li t1, 2048
    add a0, a0, t1
    addi t0, t0, -1
    bne t0, zero, stop
li a7, 1
ecall
li a7, 10
ecall
