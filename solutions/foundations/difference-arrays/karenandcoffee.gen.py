"""Random small test for Codeforces 816B Karen and Coffee.

Usage: python3 karenandcoffee.gen.py <seed>
Temperatures usually stay in 1..12 so a failing test is easy to read. Sometimes the coordinates are
pushed to the top of the range (up to 200000) to catch a diff array that is one cell too short.
"""
import random
import sys

rng = random.Random(int(sys.argv[1]))
MAXT = 200000
n = rng.randint(1, 7)
k = rng.randint(1, n)
q = rng.randint(1, 7)
if rng.random() < 0.25:
    lo, hi = MAXT - 10, MAXT  # recipes and questions that touch the last temperature
else:
    lo, hi = 1, 12


def segment():
    a = rng.randint(lo, hi)
    b = rng.randint(lo, hi)
    return min(a, b), max(a, b)


print(n, k, q)
for _ in range(n):
    print(*segment())
for _ in range(q):
    print(*segment())
