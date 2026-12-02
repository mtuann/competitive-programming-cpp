"""Random small test for CSES 1091 Concert Tickets.

Usage: python3 concerttickets.gen.py <seed>
A small price range forces equal prices (one copy must be sold at a time) and budgets
below every price (answer -1); sometimes values reach 1e9, the real limit.
"""
import random
import sys

rng = random.Random(int(sys.argv[1]))
n = rng.randint(1, 8)
m = rng.randint(1, 8)
hi = rng.choice([3, 10, 10**9])
print(n, m)
print(*[rng.randint(1, hi) for _ in range(n)])
print(*[rng.randint(1, hi) for _ in range(m)])
