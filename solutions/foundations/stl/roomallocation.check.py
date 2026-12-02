"""Checker for CSES 1164 Room Allocation (any optimal assignment is accepted).

Usage: python3 roomallocation.check.py <input> <solution-output> <brute-output>
Exits 0 when the solution uses exactly the brute force's number of rooms k, every room number
is in 1..k, and two customers in one room never overlap (the first leaves before the next arrives).
"""
import sys

data = open(sys.argv[1]).read().split()
n = int(data[0])
stays = [(int(data[1 + 2 * i]), int(data[2 + 2 * i])) for i in range(n)]
got = open(sys.argv[2]).read().split()
expected = open(sys.argv[3]).read().split()
k = int(expected[0])

if len(got) != n + 1 or not all(t.isdigit() for t in got):
    sys.exit(f"expected {n + 1} numbers, got {got}")
if int(got[0]) != k:
    sys.exit(f"used {got[0]} rooms, the minimum is {k}")
by_room = {}
for i, t in enumerate(got[1:]):
    r = int(t)
    if not 1 <= r <= k:
        sys.exit(f"customer {i + 1}: room {r} not in 1..{k}")
    by_room.setdefault(r, []).append(stays[i])
for r, lst in by_room.items():
    lst.sort()
    for (a1, b1), (a2, b2) in zip(lst, lst[1:]):
        if not b1 < a2:
            sys.exit(f"room {r}: stays [{a1}, {b1}] and [{a2}, {b2}] overlap")
