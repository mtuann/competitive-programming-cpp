// Test generator for AtCoder ABC213 C Reorder Cards (1 <= H, W <= 1e9, 1 <= N <= min(1e5, HW),
// 1 <= A_i <= H, 1 <= B_i <= W, all (A_i, B_i) distinct).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "H W N", then N lines "A B".
//   small  N <= 12 on a grid up to 8 x 8 (many shared rows and columns) or, one test in four, up to 1e9
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = 1e5, H = W = 1e9; shape by seed % 3: 0 random, 1 all cards on one row (column ranks
//          1..N), 2 a few distinct rows and columns (heavy duplicates)
// Edge cases:
//   1. N = 1 at (1e9, 1e9): answer 1 1
//   2. N = 1 at (1, 1)
//   3. all cards in one column, rows in decreasing order
//   4. a full 3 x 3 block (nothing to delete)
//   5. coordinates 1 and 1e9 only (the extremes, rank 1 and 2)
//   6. equal rows with different columns and equal columns with different rows (duplicates must share a rank)
//   7. the diagonal 1, 10, ..., 1e9 given in reverse order
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <set>
#include <string>
#include <utility>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

using P = pair<long long, long long>;
void print(long long h, long long w, const vector<P> &c) {
    cout << h << ' ' << w << ' ' << c.size() << '\n';
    for (auto [a, b] : c) cout << a << ' ' << b << '\n';
}

bool edge(int k) {
    const long long B = 1000000000;
    vector<P> c;
    switch (k) {
        case 1: c = {{B, B}}; break;
        case 2: c = {{1, 1}}; break;
        case 3: c = {{900, 7}, {500, 7}, {20, 7}, {3, 7}}; break;
        case 4: for (int i = 1; i <= 3; ++i) for (int j = 1; j <= 3; ++j) c.push_back({i, j}); break;
        case 5: c = {{B, 1}, {1, B}, {B, B}}; break;
        case 6: c = {{5, 9}, {5, 2}, {8, 2}, {5, 100}, {1, 9}}; break;
        case 7: { long long p = B; while (p >= 1) { c.push_back({p, p}); p /= 10; } break; }
        default: return false;
    }
    print(B, B, c);
    return true;
}

// Distinct random cells with rows in [1, hr] and columns in [1, hc].
vector<P> cells(int n, long long hr, long long hc) {
    set<P> used;
    vector<P> c;
    while ((int)c.size() < n) {
        P p = {rnd(1, hr), rnd(1, hc)};
        if (used.insert(p).second) c.push_back(p);
    }
    return c;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    const long long B = 1000000000;
    if (mode == "max") {
        const int N = 100000;
        int shape = seed % 3;
        vector<P> c;
        if (shape == 0) c = cells(N, B, B);
        else if (shape == 1) {
            vector<long long> cols;
            set<long long> used;
            while ((int)cols.size() < N) { long long y = rnd(1, B); if (used.insert(y).second) cols.push_back(y); }
            for (long long y : cols) c.push_back({777, y});
        } else {
            vector<long long> rs(400), cs(400);
            for (auto &x : rs) x = rnd(1, B);
            for (auto &x : cs) x = rnd(1, B);
            set<P> used;
            while ((int)c.size() < N) {
                P p = {rs[rnd(0, 399)], cs[rnd(0, 399)]};
                if (used.insert(p).second) c.push_back(p);
            }
        }
        print(B, B, c);
        return 0;
    }
    bool big = rnd(0, 3) == 0;
    long long h = big ? rnd(1, B) : rnd(1, 8), w = big ? rnd(1, B) : rnd(1, 8);
    int n = (int)rnd(1, min(12LL, h * w));
    print(h, w, cells(n, h, w));
    return 0;
}
