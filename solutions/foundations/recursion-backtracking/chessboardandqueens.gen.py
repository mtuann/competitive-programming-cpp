"""Random board for CSES 1624 Chessboard and Queens.

Usage: python3 chessboardandqueens.gen.py <seed>
The board is always 8 x 8 (fixed by the problem). The density of reserved squares varies per seed:
empty boards (answer 92), sparse boards, and dense boards where the answer is often 0.
"""
import random
import sys

rng = random.Random(int(sys.argv[1]))
density = rng.choice([0.0, 0.05, 0.1, 0.2, 0.35, 0.6])
for _ in range(8):
    print(''.join('*' if rng.random() < density else '.' for _ in range(8)))
