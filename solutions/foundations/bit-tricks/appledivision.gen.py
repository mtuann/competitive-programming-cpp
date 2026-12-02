"""Random small test for CSES 1623 Apple Division.

Usage: python3 appledivision.gen.py <seed>
n stays small (1..10) so a failing test is easy to read; sometimes n is 1 or 20,
and sometimes weights reach 1e9 so a sum kept in int overflows.
"""
import random
import sys

rng = random.Random(int(sys.argv[1]))
r = rng.random()
if r < 0.1:
    n = 1
elif r < 0.2:
    n = 20
else:
    n = rng.randint(2, 10)
big = rng.random() < 0.3
weights = [rng.randint(1, 10**9) if big else rng.randint(1, 9) for _ in range(n)]
print(n)
print(*weights)
