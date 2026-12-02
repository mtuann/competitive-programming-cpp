// Test generator for CSES 1735 Range Updates and Sums (1 <= n, q <= 2e5, 1 <= t_i, x <= 1e6).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n q", t_1..t_n, then q operations
// "1 a b x" (add x), "2 a b x" (set to x) or "3 a b" (sum).
//   small  n <= 12, q <= 16, values <= 9, half of the ranges long; at n <= 12 the default block size is
//          1, 2 or 3, so ranges inside one block, across two blocks and over whole blocks all occur
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = q = 2e5; the shape depends on seed % 4:
//          0 random operations, 1 full-range add / set / sum (every block tagged, sums near 4e16),
//          2 ranges that start and end in the middle of blocks (two partial blocks every time),
//          3 alternating set and add on overlapping ranges (set tag then add tag on the same block)
// Edge cases:
//   1. n = 1: every operation on the single cell
//   2. the page's worked example (n = 10, B = 3, ragged last block)
//   3. set tag, then add tag on the middle block (n = 9, B = 3), then a sum of one of its cells
//   4. add tag, then set tag on the middle block (the set must clear the add), then a sum of one cell
//   5. a range covering exactly one whole block, and ranges ending at a block boundary
//   6. large sums: n = 2e5 cells at 1e6 plus 20 full-range adds of 1e6 (4.2e12, overflows int)
//   7. ranges in the ragged last block only (n = 11, B = 3)
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

struct Op { int type, a, b; long long x; };

void print(const vector<long long> &t, const vector<Op> &ops) {
    string out = to_string(t.size()) + ' ' + to_string(ops.size()) + '\n';
    for (size_t i = 0; i < t.size(); ++i) out += to_string(t[i]) + (i + 1 < t.size() ? ' ' : '\n');
    for (auto &o : ops) {
        out += to_string(o.type) + ' ' + to_string(o.a) + ' ' + to_string(o.b);
        if (o.type != 3) out += ' ' + to_string(o.x);
        out += '\n';
    }
    cout << out;
}

bool edge(int c) {
    const long long X = 1000000;
    switch (c) {
        case 1: print({5}, {{3, 1, 1, 0}, {1, 1, 1, X}, {3, 1, 1, 0}, {2, 1, 1, 1}, {1, 1, 1, 2}, {3, 1, 1, 0}}); return true;
        case 2: print({3, 1, 4, 1, 5, 9, 2, 6, 5, 3}, {{3, 2, 8, 0}, {1, 2, 8, 2}, {2, 5, 10, 1}, {1, 2, 10, 3}, {3, 1, 8, 0}, {3, 1, 10, 0}, {3, 5, 5, 0}}); return true;
        case 3: print({1, 2, 3, 4, 5, 6, 7, 8, 9}, {{2, 1, 9, 4}, {1, 1, 9, 3}, {3, 5, 5, 0}, {1, 2, 8, 1}, {3, 1, 2, 0}, {3, 4, 4, 0}, {3, 1, 9, 0}}); return true;
        case 4: print({1, 1, 1, 1, 1, 1, 1, 1, 1}, {{1, 1, 9, 5}, {2, 1, 9, 2}, {3, 4, 6, 0}, {3, 5, 5, 0}, {1, 1, 9, 1}, {3, 1, 9, 0}}); return true;
        case 5: print({9, 8, 7, 6, 5, 4, 3, 2, 1}, {{1, 4, 6, 1}, {3, 4, 6, 0}, {2, 1, 3, 7}, {3, 1, 3, 0}, {3, 3, 4, 0}, {3, 6, 7, 0}}); return true;
        case 6: {
            const int N = 200000;
            vector<long long> t(N, X);
            vector<Op> ops;
            for (int i = 0; i < 20; ++i) ops.push_back({1, 1, N, X});
            ops.push_back({3, 1, N, 0});
            ops.push_back({3, 2, N - 1, 0});
            print(t, ops);
            return true;
        }
        case 7: print({1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11}, {{1, 10, 11, 5}, {3, 10, 11, 0}, {2, 11, 11, 1}, {3, 9, 11, 0}, {3, 1, 11, 0}}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<long long> t;
    vector<Op> ops;
    if (mode == "max") {
        const int N = 200000, B = 447;
        const long long X = 1000000;
        int shape = seed % 4;
        for (int i = 0; i < N; ++i) t.push_back(rnd(1, X));
        for (int i = 0; i < N; ++i) {
            int type = (int)rnd(1, 3), a = (int)rnd(1, N), b = (int)rnd(a, N);
            if (shape == 1) a = 1, b = N;
            if (shape == 2) {  // both ends strictly inside a block, at least one whole block between
                int bl = (int)rnd(0, N / B - 3), br = (int)rnd(bl + 2, N / B - 1);
                a = bl * B + (int)rnd(1, B - 1) + 1, b = br * B + (int)rnd(0, B - 2) + 1;
            }
            if (shape == 3) type = i % 3 == 0 ? 2 : (i % 3 == 1 ? 1 : 3);  // set, add, sum, set, ...
            if (shape == 1 && type == 2 && i > N / 2) type = 1;  // keep sums large in the second half
            ops.push_back({type, a, b, rnd(1, X)});
        }
    } else {
        int n = (int)rnd(1, 12), q = (int)rnd(1, 16);
        for (int i = 0; i < n; ++i) t.push_back(rnd(1, 9));
        for (int i = 0; i < q; ++i) {
            int a = (int)rnd(1, n), b = (int)rnd(a, n);
            if (rnd(0, 1)) a = (int)rnd(1, min(n, 2)), b = (int)rnd(max(a, n - 1), n);  // long: whole blocks get tags
            ops.push_back({(int)rnd(1, 3), a, b, rnd(1, 9)});
        }
    }
    print(t, ops);
    return 0;
}
