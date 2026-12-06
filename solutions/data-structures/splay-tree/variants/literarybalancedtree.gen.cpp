// Test generator for Luogu P3391 (1 <= n, m <= 10^5, 1 <= l <= r <= n; the sequence starts as 1, 2, ..., n).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n m", then m lines "l r".
//   small  1 <= n <= 10, 1 <= m <= 10
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = m = 10^5, shape by seed % 4: 0 random ranges; 1 the whole sequence [1, n] every time (the largest tag);
//          2 short ranges [i, i + 1] sweeping left to right (sequential access); 3 ranges [1, r] and [l, n] that
//          touch the sentinels, alternating
// Edge cases:
//   1. the Luogu sample
//   2. n = 1, reverse [1, 1]
//   3. n = 2, reverse [1, 2] three times (an odd number of flips)
//   4. single-element ranges [i, i] only (nothing changes)
//   5. the whole sequence twice (back to 1..n), then [1, n - 1] and [2, n]
//   6. nested ranges: [1, 8], [2, 7], [3, 6], [4, 5] (tags pushed through tags)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <utility>
#include <vector>
using namespace std;

mt19937_64 rng;
int rnd(int lo, int hi) { return lo + (int)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(int n, const vector<pair<int, int>> &q) {
    cout << n << ' ' << q.size() << '\n';
    for (auto [l, r] : q) cout << l << ' ' << r << '\n';
}

bool edge(int k) {
    switch (k) {
        case 1: print(5, {{1, 3}, {1, 3}, {1, 4}}); break;
        case 2: print(1, {{1, 1}}); break;
        case 3: print(2, {{1, 2}, {1, 2}, {1, 2}}); break;
        case 4: print(6, {{1, 1}, {6, 6}, {3, 3}, {4, 4}}); break;
        case 5: print(7, {{1, 7}, {1, 7}, {1, 6}, {2, 7}}); break;
        case 6: print(9, {{1, 8}, {2, 7}, {3, 6}, {4, 5}}); break;
        default: return false;
    }
    return true;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    ios::sync_with_stdio(false);
    int n, m;
    vector<pair<int, int>> q;
    if (mode != "max") {
        n = rnd(1, 10), m = rnd(1, 10);
        for (int i = 0; i < m; ++i) {
            int l = rnd(1, n), r = rnd(1, n);
            q.push_back({min(l, r), max(l, r)});
        }
    } else {
        n = m = 100000;
        int shape = (int)(seed % 4);
        for (int i = 0; i < m; ++i) {
            if (shape == 0) {
                int l = rnd(1, n), r = rnd(1, n);
                q.push_back({min(l, r), max(l, r)});
            } else if (shape == 1) {
                q.push_back({1, n});
            } else if (shape == 2) {
                int l = i % (n - 1) + 1;
                q.push_back({l, l + 1});
            } else {
                q.push_back(i % 2 ? make_pair(rnd(1, n), n) : make_pair(1, rnd(1, n)));
            }
        }
    }
    print(n, q);
    return 0;
}
