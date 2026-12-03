// Test generator for CSES 1739 Forest Queries II (n <= 1000, q <= 2e5).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n q", n rows of '.'/'*', then q lines,
// "1 y x" (toggle a cell) or "2 y1 x1 y2 x2" (count trees, y1 <= y2, x1 <= x2), all 1-based.
//   small  n <= 6, q <= 8 (readable); tree density by seed: sparse, half, dense; about half toggles
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1000, q = 2e5; shape by seed % 3: 0 random grid, half toggles, random rectangles;
//          1 full grid, toggles at (1, 1) and questions on the whole grid; 2 random grid, every
//          question from (2, 2) to a cell with many one-bits (all four prefix terms are long)
// Edge cases:
//   1. n = 1, an empty cell: ask, plant, ask, remove, ask
//   2. n = 1, a tree: ask
//   3. the CSES sample (the worked example of the page)
//   4. all trees, n = 3: remove every cell one by one, asking the whole grid in between
//   5. no trees, n = 4: plant the four corners, ask each 1 x 1 corner and the whole grid
//   6. the same cell toggled twice, then asked (back to the start)
//   7. n = 8 (a power of two): rectangles touching row 1 / column 1, a full row, a full column, the
//      bottom-right cell before and after a toggle
//   8. one tree in the middle of n = 5; rectangles that just miss it on each side
//   9. n = 9 (just above a power of two): the last row, the last column, the whole grid
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

struct Op { int type, y1, x1, y2, x2; };
Op ask(int y1, int x1, int y2, int x2) { return {2, y1, x1, y2, x2}; }
Op flip(int y, int x) { return {1, y, x, 0, 0}; }

void print(const vector<string> &g, const vector<Op> &ops) {
    string out = to_string(g.size()) + ' ' + to_string(ops.size()) + '\n';
    for (const auto &row : g) out += row + '\n';
    for (const auto &o : ops) {
        if (o.type == 1) out += "1 " + to_string(o.y1) + ' ' + to_string(o.x1) + '\n';
        else out += "2 " + to_string(o.y1) + ' ' + to_string(o.x1) + ' ' + to_string(o.y2) + ' ' + to_string(o.x2) + '\n';
    }
    cout << out;
}

bool edge(int c) {
    switch (c) {
        case 1: print({"."}, {ask(1, 1, 1, 1), flip(1, 1), ask(1, 1, 1, 1), flip(1, 1), ask(1, 1, 1, 1)}); return true;
        case 2: print({"*"}, {ask(1, 1, 1, 1)}); return true;
        case 3: print({".*..", "*.**", "**..", "****"}, {ask(2, 2, 3, 4), flip(3, 3), ask(2, 2, 3, 4)}); return true;
        case 4: {
            vector<Op> ops;
            for (int y = 1; y <= 3; ++y)
                for (int x = 1; x <= 3; ++x) ops.push_back(flip(y, x)), ops.push_back(ask(1, 1, 3, 3));
            print({"***", "***", "***"}, ops);
            return true;
        }
        case 5:
            print({"....", "....", "....", "...."},
                  {flip(1, 1), flip(1, 4), flip(4, 1), flip(4, 4), ask(1, 1, 1, 1), ask(1, 4, 1, 4), ask(4, 1, 4, 1),
                   ask(4, 4, 4, 4), ask(1, 1, 4, 4), ask(2, 2, 3, 3)});
            return true;
        case 6: print({"*.", ".*"}, {flip(2, 1), flip(2, 1), ask(1, 1, 2, 2), ask(2, 1, 2, 1)}); return true;
        case 7: {
            vector<string> g = {"*.*.*.*.", ".*.*.*.*", "**..**..", "..**..**", "****....", "....****", "*......*", ".******."};
            print(g, {ask(1, 1, 8, 8), ask(1, 1, 1, 8), ask(1, 1, 8, 1), ask(1, 3, 5, 6), ask(3, 1, 7, 2), ask(8, 8, 8, 8),
                      flip(8, 8), ask(5, 5, 8, 8), ask(2, 2, 7, 7)});
            return true;
        }
        case 8:
            print({".....", ".....", "..*..", ".....", "....."},
                  {ask(1, 1, 2, 5), ask(4, 1, 5, 5), ask(1, 1, 5, 2), ask(1, 4, 5, 5), ask(3, 3, 3, 3), ask(2, 2, 4, 4)});
            return true;
        case 9: {
            vector<string> g(9, string(9, '.'));
            for (int y = 0; y < 9; ++y) g[y][(y * 4) % 9] = '*', g[y][8] = '*';
            print(g, {ask(1, 1, 9, 9), ask(9, 1, 9, 9), ask(1, 9, 9, 9), ask(1, 1, 8, 8), ask(2, 2, 9, 9), flip(9, 9),
                      ask(9, 9, 9, 9), ask(1, 1, 9, 9)});
            return true;
        }
    }
    return false;
}

vector<string> randomGrid(int n, int densityPercent) {
    vector<string> g(n, string(n, '.'));
    for (auto &row : g)
        for (char &c : row) c = rnd(1, 100) <= densityPercent ? '*' : '.';
    return g;
}

Op randomAsk(int n) {
    int y1 = rnd(1, n), y2 = rnd(1, n), x1 = rnd(1, n), x2 = rnd(1, n);
    return ask(min(y1, y2), min(x1, x2), max(y1, y2), max(x1, x2));
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<string> g;
    vector<Op> ops;
    if (mode == "max") {
        const int N = 1000, Q = 200000;
        int shape = seed % 3;
        g = shape == 1 ? vector<string>(N, string(N, '*')) : randomGrid(N, 50);
        const int many[] = {511, 767, 895, 959, 991, 1000};  // values with many one-bits
        for (int i = 0; i < Q; ++i) {
            if (shape == 1) ops.push_back(i % 2 ? ask(1, 1, N, N) : flip(1, 1));
            else if (shape == 2) {
                if (i % 4 == 0) ops.push_back(flip(rnd(1, N), rnd(1, N)));
                else ops.push_back(ask(2, 2, many[rnd(0, 5)], many[rnd(0, 5)]));
            } else ops.push_back(rnd(0, 1) ? flip(rnd(1, N), rnd(1, N)) : randomAsk(N));
        }
    } else {
        int n = rnd(1, 6), q = rnd(1, 8);
        int density[3] = {15, 50, 85};
        g = randomGrid(n, density[seed % 3]);
        for (int i = 0; i < q; ++i) ops.push_back(rnd(0, 1) ? flip(rnd(1, n), rnd(1, n)) : randomAsk(n));
    }
    print(g, ops);
    return 0;
}
