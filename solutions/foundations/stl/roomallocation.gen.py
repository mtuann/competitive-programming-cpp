"""Random small test for CSES 1164 Room Allocation.

Usage: python3 roomallocation.gen.py <seed>
Short day ranges force touching intervals (one leaves on the day another arrives: they may NOT
share a room) and one-day stays a = b; sometimes days reach 1e9, the real limit.
"""
import random
import sys

rng = random.Random(int(sys.argv[1]))
n = rng.randint(1, 8)
hi = rng.choice([4, 10, 10**9])
print(n)
for _ in range(n):
    a = rng.randint(1, hi)
    b = rng.randint(a, min(hi, a + rng.choice([0, 1, 3, hi])))
    print(a, b)
