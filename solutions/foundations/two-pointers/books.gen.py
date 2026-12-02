"""Random small test for Codeforces 279B Books (longest subarray with sum <= t).

Usage: python3 books.gen.py <seed>
Small n keeps a failing test readable. Sometimes values are huge (sums above 2^31 catch int
overflow), sometimes t is smaller than every book (answer 0).
"""
import random
import sys

rng = random.Random(int(sys.argv[1]))
n = rng.randint(1, 10)
mode = rng.random()
if mode < 0.2:
    a = [rng.randint(10**8, 10**9) for _ in range(n)]  # big values: the window sum needs long long
    t = rng.randint(10**9, 4 * 10**9)
else:
    a = [rng.randint(1, 9) for _ in range(n)]
    t = rng.randint(0, 20) if mode < 0.3 else rng.randint(1, 20)
print(n, t)
print(*a)
