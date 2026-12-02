// Test generator for CSES 1192 Counting Rooms (1 <= n, m <= 1000, '.' floor, '#' wall).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n m" and n rows.
//   small  n, m <= 6, wall density random per test (from almost empty to almost full)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = m = 1000; shape by seed % 4: 0 random 45% walls, 1 all floor (one room, a huge stack),
//          2 checkerboard (500 000 one-cell rooms), 3 a snake corridor (one room, path of ~500 000 cells)
// Edge cases:
//   1. 1 x 1 floor (1 room)
//   2. 1 x 1 wall (0 rooms)
//   3. one row with walls between floor runs: "..#.#..#" (3 rooms)
//   4. one column of floor (1 room)
//   5. diagonal neighbours only: "#." / ".#" (2 rooms: diagonal is not a move)
//   6. all walls 3 x 4 (0 rooms)
//   7. a room that wraps around a wall block (a cycle of floor cells, 1 room)
//   8. floor cells on all four borders but separated (4 rooms touching the edges)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<string> &g) {
    cout << g.size() << ' ' << g[0].size() << '\n';
    for (auto &row : g) cout << row << '\n';
}

bool edge(int c) {
    switch (c) {
        case 1: print({"."}); return true;
        case 2: print({"#"}); return true;
        case 3: print({"..#.#..#"}); return true;
        case 4: print({".", ".", ".", ".", "."}); return true;
        case 5: print({"#.", ".#"}); return true;
        case 6: print({"####", "####", "####"}); return true;
        case 7: print({".....", ".###.", "....."}); return true;
        case 8: print({"#.#", ".#.", "#.#"}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<string> g;
    if (mode == "max") {
        const int N = 1000;
        g.assign(N, string(N, '.'));
        int shape = seed % 4;
        for (int r = 0; r < N; ++r)
            for (int c = 0; c < N; ++c) {
                if (shape == 0) g[r][c] = rnd(0, 99) < 45 ? '#' : '.';
                if (shape == 2) g[r][c] = (r + c) % 2 ? '#' : '.';
                if (shape == 3 && r % 2 == 1) g[r][c] = (r % 4 == 1 ? c != N - 1 : c != 0) ? '#' : '.';
            }
    } else {
        int n = rnd(1, 6), m = rnd(1, 6), wall = rnd(0, 90);
        g.assign(n, string(m, '.'));
        for (auto &row : g)
            for (auto &ch : row) ch = rnd(0, 99) < wall ? '#' : '.';
    }
    print(g);
    return 0;
}
