# Reference decoder for ANIMATION.md. Start with clear LED memory.
# s0 = first LED address, s1 = packets left, s2 = ticks, s3 = row mask
li s0, 256
li a7, 5
ecall
mv s1, a0

packet:
    li a7, 5                 # send_rows leaves a7 set to print
    ecall
    mv s2, a0
    ecall
    mv s3, a0
    jal ra, patch_rows       # only once per packet

tick:
    jal ra, send_rows
    addi s2, s2, -1
    bne s2, zero, tick
    addi s1, s1, -1
    bne s1, zero, packet
    li a7, 10
    ecall

# Read the LED data without changing it. Clobbers a0, a7, t0 and t1.
send_rows:
    li a7, 1
    mv t0, s0
    li t1, 8
send:
    lbu a0, 0(t0)
    ecall
    addi t0, t0, 1
    addi t1, t1, -1
    bne t1, zero, send
    ret

# Mask bit 7 selects row 0. Consume exactly one delta per set bit.
# Clobbers a0, a7 and t0 through t3.
patch_rows:
    li a7, 5
    mv t0, s0
    li t1, 128
row:
    and t2, s3, t1
    beq t2, zero, next_row
    ecall
    lbu t3, 0(t0)
    xor t3, t3, a0
    sb t3, 0(t0)
next_row:
    addi t0, t0, 1
    srli t1, t1, 1
    bne t1, zero, row
    ret
