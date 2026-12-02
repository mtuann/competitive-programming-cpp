"""Random small test for CSES 1651 Range Update Queries.

Usage: python3 rangeupdatequeries.gen.py <seed>
Small n and q keep a failing test readable; sometimes values reach 1e9 so that a point value
(initial value plus many updates) overflows 32-bit integers.
"""
import random
import sys

rng = random.Random(int(sys.argv[1]))
n = rng.randint(1, 8)
q = rng.randint(1, 10)
big = rng.random() < 0.3
top = 10**9 if big else 9
print(n, q)
print(*[rng.randint(1, top) for _ in range(n)])
for _ in range(q):
    if rng.random() < 0.5:
        a = rng.randint(1, n)
        b = rng.randint(a, n)
        print(1, a, b, rng.randint(1, top))
    else:
        print(2, rng.randint(1, n))
