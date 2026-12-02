"""Random small test for CSES 1084 Apartments.

Usage: python3 apartments.gen.py <seed>
At most 8 applicants and 8 apartments (the brute force is exponential in m). Small value
ranges create many ties and near misses (|a - b| == k), where greedy matching bugs show up.
"""
import random
import sys

rng = random.Random(int(sys.argv[1]))
n = rng.randint(1, 8)
m = rng.randint(1, 8)
hi = rng.choice([5, 10, 30, 10**9])
k = rng.randint(0, 3) if hi < 10**9 else rng.randint(0, 10**9)
print(n, m, k)
print(*[rng.randint(1, hi) for _ in range(n)])
print(*[rng.randint(1, hi) for _ in range(m)])
