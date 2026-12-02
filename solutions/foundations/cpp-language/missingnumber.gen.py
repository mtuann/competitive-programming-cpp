"""Random test for CSES 1083 Missing Number.

Usage: python3 missingnumber.gen.py <seed>
Usually a small n (readable failures); every 10th seed uses n = 200000, the real limit,
where n * (n + 1) / 2 = 20000100000 does not fit in a 32-bit int.
"""
import random
import sys

seed = int(sys.argv[1])
rng = random.Random(seed)
n = 200000 if seed % 10 == 0 else rng.randint(2, 10)
values = list(range(1, n + 1))
values.remove(rng.randint(1, n))
rng.shuffle(values)
print(n)
print(*values)
