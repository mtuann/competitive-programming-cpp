"""Random small test for CSES 1646 Static Range Sum Queries.

Usage: python3 staticrangesumqueries.gen.py <seed>
Small n keeps a failing test easy to read; values reach 1e9 so overflow bugs show up.
"""
import random
import sys

rng = random.Random(int(sys.argv[1]))
n = rng.randint(1, 8)
q = rng.randint(1, 8)
big = rng.random() < 0.3  # sometimes use huge values to catch int overflow
values = [rng.randint(1, 10**9) if big else rng.randint(1, 9) for _ in range(n)]
print(n, q)
print(*values)
for _ in range(q):
    l = rng.randint(1, n)
    r = rng.randint(l, n)
    print(l, r)
