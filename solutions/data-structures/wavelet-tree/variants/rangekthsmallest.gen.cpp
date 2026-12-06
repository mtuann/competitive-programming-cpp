// Test generator for Library Checker Range Kth Smallest: 1 <= N, Q <= 2*10^5, 0 <= a_i <= 10^9,
// queries "l r k" with 0 <= l < r <= N and 0 <= k < r - l (0-based, half-open, 0-based k).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  N 1..12, values in 0..4 or 0..10^9, Q 1..10
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = Q = 2*10^5; by seed % 3: random values and ranges; all values 0 (one rank, LOG = 1);
//          sigma = 2^17 + 1 distinct values (one more than a power of two: an 18th level) with long ranges
// Edge cases:
//   1. the statement sample
//   2. N = 1, a = 0
//   3. N = 1, a = 10^9
//   4. all equal values, every (l, r, k) with N = 5
//   5. two distinct values 0 and 10^9 alternating, every (l, r, k) with N = 6
//   6. sigma = 4 = 2^2 and sigma = 5 (the level count changes), every query on the whole array
//   7. increasing 0..7 and every single-element query
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }
struct Q { int l, r, k; };

void print(const vector<long long> &a, const vector<Q> &qs) {
    string out = to_string(a.size()) + " " + to_string(qs.size()) + "\n";
    for (size_t i = 0; i < a.size(); ++i) out += to_string(a[i]) + (i + 1 == a.size() ? "\n" : " ");
    for (auto &q : qs) out += to_string(q.l) + " " + to_string(q.r) + " " + to_string(q.k) + "\n";
    fputs(out.c_str(), stdout);
}
vector<Q> all_queries(int n) {
    vector<Q> qs;
    for (int l = 0; l < n; ++l)
        for (int r = l + 1; r <= n; ++r)
            for (int k = 0; k < r - l; ++k) qs.push_back({l, r, k});
    return qs;
}
Q query(int n, int minlen) {
    int len = (int)rnd(minlen, n), l = (int)rnd(0, n - len);
    return {l, l + len, (int)rnd(0, len - 1)};
}

bool edge(int c) {
    switch (c) {
        case 1: print({1, 4, 0, 1, 3}, {{0, 5, 2}, {1, 3, 1}, {3, 4, 0}}); break;
        case 2: print({0}, {{0, 1, 0}}); break;
        case 3: print({1000000000}, {{0, 1, 0}}); break;
        case 4: print({7, 7, 7, 7, 7}, all_queries(5)); break;
        case 5: print({0, 1000000000, 0, 1000000000, 0, 1000000000}, all_queries(6)); break;
        case 6: {
            vector<long long> a = {3, 0, 2, 1, 3, 0, 2, 1, 9, 9};
            vector<Q> qs;
            for (int k = 0; k < 8; ++k) qs.push_back({0, 8, k});    // sigma 4 on [0, 8)
            for (int k = 0; k < 10; ++k) qs.push_back({0, 10, k});  // sigma 5 overall
            print(a, qs);
            break;
        }
        case 7: {
            vector<long long> a;
            vector<Q> qs;
            for (int i = 0; i < 8; ++i) a.push_back(i), qs.push_back({i, i + 1, 0});
            print(a, qs);
            break;
        }
        default: return false;
    }
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<long long> a;
    vector<Q> qs;
    if (mode == "max") {
        int n = 200000, q = 200000, kind = seed % 3;
        for (int i = 0; i < n; ++i)
            a.push_back(kind == 0 ? rnd(0, 1000000000) : kind == 1 ? 0 : (long long)(i % 131073) * 7000);
        if (kind == 2) shuffle(a.begin(), a.end(), rng);
        for (int t = 0; t < q; ++t) qs.push_back(query(n, kind == 2 ? n / 2 : 1));
        print(a, qs);
        return 0;
    }
    int n = (int)rnd(1, 12);
    long long hi = seed % 2 ? 4 : 1000000000;
    for (int i = 0; i < n; ++i) a.push_back(rnd(0, hi));
    for (int t = (int)rnd(1, 10); t > 0; --t) qs.push_back(query(n, 1));
    print(a, qs);
    return 0;
}
