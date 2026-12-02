"""Random small test for CSES 1094 Increasing Array.

Usage: python3 increasingarray.gen.py <seed>
Small n keeps a failing test easy to read. Sometimes values reach 1e9 (with a big first value and
small later ones), so a 32-bit move counter overflows; sometimes all values are equal or n = 1.
"""
import random
import sys

rng = random.Random(int(sys.argv[1]))
n = rng.randint(1, 8)
mode = rng.random()
if mode < 0.2:
    # huge first value, tiny rest: answer about (n - 1) * 1e9, beyond 2^31 - 1 when n >= 4
    values = [10**9] + [rng.randint(1, 3) for _ in range(n - 1)]
elif mode < 0.35:
    v = rng.randint(1, 5)
    values = [v] * n
elif mode < 0.5:
    values = [rng.randint(1, 10**9) for _ in range(n)]
else:
    values = [rng.randint(1, 6) for _ in range(n)]
print(n)
print(*values)
