"""Random small test for CSES 1090 Ferris Wheel.

Usage: python3 ferriswheel.gen.py <seed>
Every weight is at most x (as in the statement). Small x gives many ties and exact fits
(p_i + p_j == x); sometimes x and the weights reach 1e9 so a pair sum exceeds int.
"""
import random
import sys

rng = random.Random(int(sys.argv[1]))
n = rng.randint(1, 10)
x = 10**9 if rng.random() < 0.2 else rng.randint(1, 12)
lo = x // 3 if x >= 3 and rng.random() < 0.5 else 1
print(n, x)
print(*(rng.randint(lo, x) for _ in range(n)))
