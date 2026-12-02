"""Random small test for CSES 1621 Distinct Numbers.

Usage: python3 distinctnumbers.gen.py <seed>
Small n keeps a failing test readable. A small value range forces many duplicates;
sometimes values reach 1e9 (the real limit) so a fixed-size frequency array would break.
"""
import random
import sys

rng = random.Random(int(sys.argv[1]))
n = rng.randint(1, 10)
hi = rng.choice([1, 3, 10, 10**9])
print(n)
print(*[rng.randint(1, hi) for _ in range(n)])
