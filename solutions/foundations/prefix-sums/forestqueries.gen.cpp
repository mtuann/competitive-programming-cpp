// Test generator for CSES 1652 Forest Queries (n <= 1000, q <= 2e5).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n q", n rows of '.'/'*', then q lines
// "y1 x1 y2 x2" with y1 <= y2 and x1 <= x2 (1-based).
//   small  n <= 6, q <= 6 (readable); tree density by seed: sparse, half, dense
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1000, q = 2e5; shape by seed % 3: 0 random grid and rectangles, 1 every cell a tree and
//          every question the whole grid (answer 1e6), 2 random grid with 1 x 1 questions
// Edge cases:
//   1. n = 1, an empty cell
//   2. n = 1, a tree
//   3. all trees, questions on the whole grid, one row, one column, one cell
//   4. no trees at all (every answer 0)
//   5. questions touching each corner, including the 1 x 1 corner (1, 1) and (n, n)
//   6. a single tree in the middle; rectangles that just miss it on each side
//   7. full rows and full columns (y1 = 1, y2 = n or x1 = 1, x2 = n)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

struct Query { int y1, x1, y2, x2; };

void print(const vector<string> &g, const vector<Query> &qs) {
    string out = to_string(g.size()) + ' ' + to_string(qs.size()) + '\n';
    for (const auto &row : g) out += row + '\n';
    for (auto [y1, x1, y2, x2] : qs)
        out += to_string(y1) + ' ' + to_string(x1) + ' ' + to_string(y2) + ' ' + to_string(x2) + '\n';
    cout << out;
}

bool edge(int c) {
    switch (c) {
        case 1: print({"."}, {{1, 1, 1, 1}}); return true;
        case 2: print({"*"}, {{1, 1, 1, 1}}); return true;
        case 3: print({"***", "***", "***"}, {{1, 1, 3, 3}, {2, 1, 2, 3}, {1, 3, 3, 3}, {2, 2, 2, 2}}); return true;
        case 4: print({"....", "....", "....", "...."}, {{1, 1, 4, 4}, {2, 2, 3, 3}, {4, 4, 4, 4}}); return true;
        case 5: print({"*..*", ".**.", ".*..", "*..*"}, {{1, 1, 1, 1}, {4, 4, 4, 4}, {1, 4, 1, 4}, {4, 1, 4, 1}, {1, 1, 4, 4}}); return true;
        case 6: print({".....", ".....", "..*..", ".....", "....."},
                      {{1, 1, 2, 5}, {4, 1, 5, 5}, {1, 1, 5, 2}, {1, 4, 5, 5}, {3, 3, 3, 3}, {2, 2, 4, 4}}); return true;
        case 7: print({"*.*.*", ".*.*.", "**...", "...**", "*****"},
                      {{1, 1, 5, 1}, {1, 3, 5, 3}, {2, 1, 2, 5}, {5, 1, 5, 5}, {1, 1, 5, 5}}); return true;
    }
    return false;
}

vector<string> randomGrid(int n, int densityPercent) {
    vector<string> g(n, string(n, '.'));
    for (auto &row : g)
        for (char &c : row) c = rnd(1, 100) <= densityPercent ? '*' : '.';
    return g;
}

Query randomQuery(int n) {
    int y1 = rnd(1, n), y2 = rnd(1, n), x1 = rnd(1, n), x2 = rnd(1, n);
    return {min(y1, y2), min(x1, x2), max(y1, y2), max(x1, x2)};
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<string> g;
    vector<Query> qs;
    if (mode == "max") {
        const int N = 1000, Q = 200000;
        int shape = seed % 3;
        g = shape == 1 ? vector<string>(N, string(N, '*')) : randomGrid(N, 50);
        for (int i = 0; i < Q; ++i) {
            if (shape == 1) qs.push_back({1, 1, N, N});
            else if (shape == 2) {
                int y = rnd(1, N), x = rnd(1, N);
                qs.push_back({y, x, y, x});
            } else qs.push_back(randomQuery(N));
        }
    } else {
        int n = rnd(1, 6), q = rnd(1, 6);
        int density[3] = {15, 50, 85};
        g = randomGrid(n, density[seed % 3]);
        for (int i = 0; i < q; ++i) qs.push_back(randomQuery(n));
    }
    print(g, qs);
    return 0;
}
