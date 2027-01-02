// Test generator for Luogu P4169: 1 <= n, m <= 3e5, 0 <= x, y <= 1e6. Prints n m, the n points, then m lines "t x y".
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n <= 6, m <= 10, coordinates at most 6 (ties, repeated points); readable
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = m = 3e5; shape by seed % 5: 0 uniform, half insertions; 1 uniform, only queries; 2 points on one
//          vertical line, queries anywhere; 3 points on a diamond, queries outside it or at its center (all points of an
//          edge are at the same distance: a k-d tree opens every box of it, far too slow); 4 insertions in
//          increasing x, queries near them
// Edge cases:
//   1. the official sample
//   2. n = m = 1, the query is the point itself (answer 0)
//   3. the corners of the plane: distance 2 * 10^6
//   4. repeated points: the same point inserted 20 times
//   5. 40 insertions, a query after each: every power of two up to 32 is rebuilt
//   6. the nearest point lies in each of the four quadrants in turn, and on the axes
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
int rnd(int lo, int hi) { return lo + (int)(rng() % (unsigned long long)(hi - lo + 1)); }
const int L = 1000000;
struct Op {
    int t, x, y;
};

void print(const vector<Op>& a, const vector<Op>& ops) {
    string out = to_string(a.size()) + ' ' + to_string(ops.size()) + '\n';
    for (auto& p : a) out += to_string(p.x) + ' ' + to_string(p.y) + '\n';
    for (auto& o : ops) out += to_string(o.t) + ' ' + to_string(o.x) + ' ' + to_string(o.y) + '\n';
    cout << out;
}

bool edge(int c) {
    vector<Op> v;
    switch (c) {
        case 1: print({{0, 1, 1}, {0, 2, 3}}, {{2, 1, 2}, {1, 3, 3}, {2, 4, 2}}); return true;
        case 2: print({{0, 5, 5}}, {{2, 5, 5}}); return true;
        case 3: print({{0, 0, 0}}, {{2, L, L}, {1, L, 0}, {2, 0, L}, {2, L, L}}); return true;
        case 4:
            for (int i = 0; i < 20; ++i) v.push_back({1, 3, 3}), v.push_back({2, i % 7, 2});
            print({{0, 9, 9}}, v);
            return true;
        case 5:
            for (int i = 0; i < 40; ++i) v.push_back({1, i * 17 % 41, i * 29 % 43}), v.push_back({2, i * 31 % 47, i * 7 % 37});
            print({{0, 100, 100}}, v);
            return true;
        case 6:
            print({{0, 10, 10}, {0, 30, 10}, {0, 10, 30}, {0, 30, 30}, {0, 20, 50}, {0, 50, 20}},
                  {{2, 11, 12}, {2, 28, 11}, {2, 12, 29}, {2, 29, 28}, {2, 20, 48}, {2, 48, 20}, {2, 20, 20}});
            return true;
    }
    return false;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<Op> a, ops;
    if (mode == "max") {
        const int N = 300000, R = 400000, shape = seed % 5;
        auto point = [&](int i) -> Op {
            if (shape == 2) return {1, L / 3, rnd(0, L)};
            if (shape == 3) {
                int d = rnd(0, R), s = rng() % 4;
                return {1, L / 2 + (s & 1 ? d : -d), L / 2 + (s & 2 ? R - d : d - R)};
            }
            if (shape == 4) return {1, i, rnd(0, L)};
            return {1, rnd(0, L), rnd(0, L)};
        };
        for (int i = 0; i < N; ++i) a.push_back(point(i));
        for (int i = 0; i < N; ++i) {
            bool bad = shape == 3 && i % 1000 == 0;
            if (bad) ops.push_back({2, L / 2 + rnd(-1, 1), L / 2 + rnd(-1, 1)});
            else if (shape != 1 && rng() % 2) ops.push_back(point(N + i));
            else if (shape == 4) ops.push_back({2, min(L, N + i + rnd(-50, 50)), rnd(0, L)});
            else if (shape == 3) ops.push_back({2, rng() % 2 ? rnd(0, 100000) : rnd(L - 100000, L), rnd(0, L)});
            else ops.push_back({2, rnd(0, L), rnd(0, L)});
        }
    } else {
        int r = rnd(1, 6), n = rnd(1, 6), m = rnd(1, 10);
        for (int i = 0; i < n; ++i) a.push_back({0, rnd(0, r), rnd(0, r)});
        for (int i = 0; i < m; ++i) ops.push_back({rnd(1, 2), rnd(0, r), rnd(0, r)});
    }
    print(a, ops);
    return 0;
}
