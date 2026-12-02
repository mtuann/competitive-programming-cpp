"""Random small test for CSES 1646 Static Range Sum Queries.

Usage: python3 staticrangesumqueries.gen.py <seed>
Small n keeps a failing test easy to read. Sometimes values reach 1e9 (catches int overflow),
sometimes they are negative (the topic page allows |x_i| <= 1e9; CSES itself has x_i >= 1).
"""
import random
import sys

rng = random.Random(int(sys.argv[1]))
n = rng.randint(1, 8)
q = rng.randint(1, 8)
mode = rng.random()
if mode < 0.3:  # huge values: sums overflow 32-bit int
    values = [rng.randint(10**9 - 10, 10**9) for _ in range(n)]
elif mode < 0.5:  # negative values allowed
    values = [rng.randint(-9, 9) for _ in range(n)]
else:
    values = [rng.randint(1, 9) for _ in range(n)]
print(n, q)
print(*values)
for _ in range(q):
    l = rng.randint(1, n)
    r = rng.randint(l, n)
    print(l, r)
