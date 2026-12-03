// Test generator for CSES 1734 Distinct Values Queries (1 <= n, q <= 2e5, 1 <= x_i <= 1e9, 1 <= a <= b <= n).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n = 1..10, q = 1..8, values 1..5 (many repeats), random ranges
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = q = 2e5; shape by seed % 3: 0 random values up to 1e9 (all distinct-ish) with random
//          ranges, 1 values from 1..10 (heavy repeats) with long ranges, 2 all queries [1, n] and [i, i]
// Edge cases:
//   1. n = 1, one query [1, 1]
//   2. all values equal: every answer is 1
//   3. all values distinct: the answer is the length
//   4. several queries with the same r (answered at the same sweep step), given in decreasing l
//   5. the CSES sample
//   6. the page's worked example: 1 2 1 3 2 2 4 1, queries (2,5) (1,3) (4,8) (3,6) -> 3 2 4 3
//   7. values 1 and 1e9 alternating (compression of extreme values), queries of length 1 and n
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<long long>& a, const vector<pair<int, int>>& qs) {
    string out = to_string(a.size()) + " " + to_string(qs.size()) + "\n";
    for (size_t i = 0; i < a.size(); ++i) out += to_string(a[i]) + (i + 1 == a.size() ? "\n" : " ");
    for (auto [l, r] : qs) out += to_string(l) + " " + to_string(r) + "\n";
    cout << out;
}

bool edge(int k) {
    switch (k) {
        case 1: print({7}, {{1, 1}}); return true;
        case 2: print({4, 4, 4, 4, 4}, {{1, 5}, {2, 3}, {5, 5}}); return true;
        case 3: print({5, 1, 4, 2, 3}, {{1, 5}, {2, 4}, {3, 3}}); return true;
        case 4: print({1, 2, 1, 2, 3, 1}, {{5, 6}, {3, 6}, {1, 6}, {6, 6}}); return true;
        case 5: print({3, 2, 3, 1, 2}, {{1, 3}, {2, 4}, {1, 5}}); return true;
        case 6: print({1, 2, 1, 3, 2, 2, 4, 1}, {{2, 5}, {1, 3}, {4, 8}, {3, 6}}); return true;
        case 7: print({1, 1000000000, 1, 1000000000, 1}, {{1, 1}, {2, 2}, {1, 5}, {2, 3}}); return true;
        default: return false;
    }
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<long long> a;
    vector<pair<int, int>> qs;
    if (mode == "max") {
        const int n = 200000, q = 200000;
        int shape = (int)(seed % 3);
        for (int i = 0; i < n; ++i) a.push_back(shape == 1 ? rnd(1, 10) : rnd(1, 1000000000));
        for (int j = 0; j < q; ++j) {
            if (shape == 2) {
                int i = (int)rnd(1, n);
                qs.push_back(j % 2 ? make_pair(1, n) : make_pair(i, i));
            } else {
                int l = (int)rnd(1, shape == 1 ? 1000 : n), r = (int)rnd(l, n);
                qs.push_back({l, r});
            }
        }
        print(a, qs);
        return 0;
    }
    int n = (int)rnd(1, 10), q = (int)rnd(1, 8);
    for (int i = 0; i < n; ++i) a.push_back(rnd(1, 5));
    for (int j = 0; j < q; ++j) {
        int l = (int)rnd(1, n), r = (int)rnd(l, n);
        qs.push_back({l, r});
    }
    print(a, qs);
    return 0;
}
