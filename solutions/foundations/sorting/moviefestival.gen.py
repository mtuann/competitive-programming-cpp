"""Random small test for CSES 1629 Movie Festival.

Usage: python3 moviefestival.gen.py <seed>
Small times create many equal ends and touching movies (end == next start);
sometimes times reach 1e9 (the real limit) to catch int/sentinel bugs.
"""
import random
import sys

rng = random.Random(int(sys.argv[1]))
n = rng.randint(1, 10)
hi = 10**9 if rng.random() < 0.2 else rng.randint(2, 12)
print(n)
for _ in range(n):
    a = rng.randint(1, hi - 1)
    b = rng.randint(a + 1, min(hi, a + rng.choice([1, 2, 3, hi])))
    print(a, b)
