"""Checker for CSES 1640 Sum of Two Values (any valid pair is accepted).

Usage: python3 sumoftwovalues.check.py <input> <solution-output> <brute-output>
Exits 0 when the solution says IMPOSSIBLE exactly when the brute force does, and otherwise
prints two different 1-based positions whose values add up to x.
"""
import sys

with open(sys.argv[1]) as f:
    data = f.read().split()
n, x = int(data[0]), int(data[1])
a = [int(v) for v in data[2 : 2 + n]]
got = open(sys.argv[2]).read().split()
expected = open(sys.argv[3]).read().split()

if expected == ["IMPOSSIBLE"]:
    if got != ["IMPOSSIBLE"]:
        sys.exit(f"expected IMPOSSIBLE, got {got}")
    sys.exit(0)
if len(got) != 2 or not all(t.lstrip("-").isdigit() for t in got):
    sys.exit(f"expected two positions, got {got}")
i, j = int(got[0]), int(got[1])
if not (1 <= i <= n and 1 <= j <= n) or i == j:
    sys.exit(f"bad positions {i} {j}")
if a[i - 1] + a[j - 1] != x:
    sys.exit(f"a[{i}] + a[{j}] = {a[i - 1] + a[j - 1]} != {x}")
