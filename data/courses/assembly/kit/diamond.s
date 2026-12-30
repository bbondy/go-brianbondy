# Eight bytes of display data. No input needed.
# Angled sides begin together and spread outward.
li t0, 256
li t1, 263
li t2, 16
li t3, 8
pair:
    or a0, t2, t3
    sb a0, 0(t0)
    sb a0, 0(t1)
    slli t2, t2, 1
    srli t3, t3, 1
    addi t0, t0, 1
    addi t1, t1, -1
    blt t0, t1, pair

li t0, 256
li t1, 264
li a7, 1
show:
    lbu a0, 0(t0)
    ecall
    addi t0, t0, 1
    bltu t0, t1, show
li a7, 10
ecall
