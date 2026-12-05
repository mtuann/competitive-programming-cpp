// Test generator for Library Checker Point Add Rectangle Sum (1 <= N, Q <= 1e5, 0 <= x, y <= 1e9,
// 0 <= w <= 1e9, queries 0 <= l < r <= 1e9, 0 <= d < u <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  N = 1..6, Q = 1..8, coordinates 0..5 (many equal keys), weights 0..9, rectangles inside [0, 6]
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = Q = 1e5; shape by seed % 3: 0 random coordinates and weights (half adds, half rectangles);
//          1 coordinates in 0..15 (every key repeated thousands of times); 2 all adds first, then all rectangles
//          (each query sees every point: the largest sums)
// Edge cases:
//   1. N = 1, Q = 1: one rectangle covering everything, [0, 1e9) x [0, 1e9)
//   2. points on the borders: x = l and y = d count, x = r and y = u do not
//   3. several points at the same coordinates (distinct points), weight-0 points
//   4. a rectangle asked before an add at its inside and again after it (time order)
//   5. coordinates 0 and 1e9: a point at x = 1e9 is never inside (r <= 1e9)
//   6. the Library Checker sample
//   7. ten points of weight 1e9 in one rectangle: the sum 1e10 overflows 32 bits
#include <array>
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

struct Op { int type; long long a, b, c, d; };  // type 0: x y w (c unused); type 1: l d r u

void print(const vector<array<long long, 3>>& pts, const vector<Op>& ops) {
    string out = to_string(pts.size()) + " " + to_string(ops.size()) + "\n";
    for (auto& p : pts) out += to_string(p[0]) + " " + to_string(p[1]) + " " + to_string(p[2]) + "\n";
    for (auto& o : ops) {
        if (o.type == 0) out += "0 " + to_string(o.a) + " " + to_string(o.b) + " " + to_string(o.c) + "\n";
        else out += "1 " + to_string(o.a) + " " + to_string(o.b) + " " + to_string(o.c) + " " + to_string(o.d) + "\n";
    }
    cout << out;
}

const long long C = 1000000000;

bool edge(int k) {
    switch (k) {
        case 1: print({{5, 7, 3}}, {{1, 0, 0, C, C}}); return true;
        case 2: print({{1, 1, 1}, {3, 1, 10}, {1, 3, 100}, {3, 3, 1000}}, {{1, 1, 1, 3, 3}, {1, 1, 1, 4, 4}, {1, 0, 0, 1, 1}}); return true;
        case 3: print({{2, 2, 5}, {2, 2, 7}, {2, 2, 0}}, {{0, 2, 2, 11, 0}, {1, 2, 2, 3, 3}, {1, 0, 0, 2, 2}}); return true;
        case 4: print({{0, 0, 1}}, {{1, 0, 0, 5, 5}, {0, 4, 4, 20, 0}, {1, 0, 0, 5, 5}, {1, 4, 4, 5, 5}}); return true;
        case 5: print({{0, 0, 1}, {C, C, 2}, {0, C, 4}, {C, 0, 8}}, {{1, 0, 0, C, C}, {1, 0, 0, 1, 1}}); return true;
        case 6: print({{0, 0, 1}, {0, 2, 10}, {2, 0, 100}, {2, 2, 1000}}, {{1, 0, 0, 2, 3}, {1, 0, 0, 3, 3}, {0, 2, 2, 10000, 0}, {0, 1, 1, 100000, 0}, {1, 1, 1, 3, 3}}); return true;
        case 7: {
            vector<array<long long, 3>> pts;
            for (int i = 0; i < 10; ++i) pts.push_back({i, i, C});
            print(pts, {{1, 0, 0, 10, 10}, {1, 3, 3, 7, 7}});
            return true;
        }
        default: return false;
    }
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<array<long long, 3>> pts;
    vector<Op> ops;
    auto rect = [&](long long hi) {
        long long l = rnd(0, hi - 1), r = rnd(l + 1, hi), d = rnd(0, hi - 1), u = rnd(d + 1, hi);
        return Op{1, l, d, r, u};
    };
    if (mode == "max") {
        const int n = 100000, q = 100000;
        int shape = (int)(seed % 3);
        long long hi = shape == 1 ? 15 : C;
        for (int i = 0; i < n; ++i) pts.push_back({rnd(0, hi), rnd(0, hi), rnd(0, C)});
        for (int i = 0; i < q; ++i) {
            bool add = shape == 2 ? i < q / 2 : rnd(0, 1) == 0;
            if (add) ops.push_back({0, rnd(0, hi), rnd(0, hi), rnd(0, C), 0});
            else ops.push_back(shape == 2 ? Op{1, 0, 0, C, C} : rect(hi));
        }
        print(pts, ops);
        return 0;
    }
    int n = (int)rnd(1, 6), q = (int)rnd(1, 8);
    for (int i = 0; i < n; ++i) pts.push_back({rnd(0, 5), rnd(0, 5), rnd(0, 9)});
    for (int i = 0; i < q; ++i) {
        if (rnd(0, 2) == 0) ops.push_back({0, rnd(0, 5), rnd(0, 5), rnd(0, 9), 0});
        else ops.push_back(rect(6));
    }
    print(pts, ops);
    return 0;
}
