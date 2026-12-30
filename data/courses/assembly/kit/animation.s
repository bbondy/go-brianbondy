# Build your LED decoder here. Open ANIMATION.md for the five milestones.
# s0 = first LED address, s1 = packets left, s2 = ticks, s3 = row mask
li s0, 256
li a7, 5
ecall
mv s1, a0

packet:
    li a7, 5
    ecall
    mv s2, a0
    ecall
    mv s3, a0

    jal ra, patch_rows
    jal ra, send_rows

    # Milestone 4. Visit any remaining packets.
    # Milestone 5. Repeat the display for the requested number of ticks.
    li a7, 10
    ecall

# Milestone 1. Print all eight current row bytes, top to bottom.
send_rows:
    ret

# Milestones 2 and 3. Apply changes to the LED bytes in RAM.
patch_rows:
    ret
