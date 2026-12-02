"""Random test for CSES 1068 Weird Algorithm (1 <= n <= 10^6).

Usage: python3 weirdalgorithm.gen.py <seed>
Mostly small n; sometimes n = 704511, whose sequence peaks at 56991483520 (overflows int),
and sometimes the edge values 1 and 10^6.
"""
import random
import sys

rng = random.Random(int(sys.argv[1]))
r = rng.random()
if r < 0.15:
    n = 704511
elif r < 0.25:
    n = rng.choice([1, 2, 10**6])
elif r < 0.6:
    n = rng.randint(1, 10**6)
else:
    n = rng.randint(1, 30)
print(n)
