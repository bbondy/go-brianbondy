# A parcel carries a three-digit hexadecimal tag in a larger number.
# Extract the top four bits of the low twelve. No input. Expect 10.
li a0, 0x12abc
jal ra, zone
li a7, 1
ecall
li a7, 10
ecall
zone:
    srli a0, a0, 8
    andi a0, a0, 15
    ret
