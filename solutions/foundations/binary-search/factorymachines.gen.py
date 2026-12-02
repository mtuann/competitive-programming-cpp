"""Random small test for CSES 1620 Factory Machines.

Usage: python3 factorymachines.gen.py <seed>
Prints "n m" and then k_1 .. k_n. Small n, m and k keep a failing test easy to read; sometimes
k reaches 1e9 so answers exceed 2^31 and int overflow shows up (m stays small for the brute force).
"""
import random
import sys

rng = random.Random(int(sys.argv[1]))
n = rng.randint(1, 5)
if rng.random() < 0.25:
    m = rng.randint(1, 2000)
    k = [rng.randint(10**8, 10**9) for _ in range(n)]
else:
    m = rng.randint(1, 20)
    k = [rng.randint(1, 10) for _ in range(n)]
print(n, m)
print(*k)
