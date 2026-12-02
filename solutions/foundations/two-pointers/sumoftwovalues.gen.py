"""Random small test for CSES 1640 Sum of Two Values.

Usage: python3 sumoftwovalues.gen.py <seed>
Small values make duplicates likely (x = 2v with v present once must be IMPOSSIBLE, twice must
be found); sometimes values near the limit 1e9, the largest sums the problem allows.
"""
import random
import sys

rng = random.Random(int(sys.argv[1]))
n = rng.randint(1, 8)
if rng.random() < 0.2:
    a = [rng.randint(10**9 - 5, 10**9) for _ in range(n)]
    x = rng.randint(2 * 10**9 - 10, 2 * 10**9)
else:
    a = [rng.randint(1, 10) for _ in range(n)]
    x = rng.randint(1, 20)
print(n, x)
print(*a)
