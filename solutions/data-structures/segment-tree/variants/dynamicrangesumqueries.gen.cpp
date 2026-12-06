// Test generator for CSES 1648 Dynamic Range Sum Queries (1 <= n, q <= 2e5, 1 <= x, u <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n q", the n values, then q queries
// "1 k u" (set a[k] = u) or "2 a b" (sum of a[a..b]).
//   small  n <= 12, q <= 12, values in 1..9 or up to 1e9 (readable)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = q = 2e5; shape by seed % 3: 0 random queries, 1 every update hits position 1 and every
//          sum is [1, n] (the longest walks), 2 all values 1e9 and only sums (the answers need 64 bits)
// Edge cases:
//   1. n = 1, one sum: the smallest tree
//   2. n = 1, set a[1] then sum: an update must add u - a[k], not u
//   3. n = 4, values 1e9: bit[4] and the sum [1, 4] are 4e9, which does not fit in int
//   4. the worked example: a = 2 1 3 4 5 1 2 6, sum [1, 7], set a[5] = 8, sum [1, 7], sum [3, 7]
//   5. n = 16 (a power of two): every prefix [1, r], so every bit[i] is read
//   6. n = 7: every one-element range [k, k] (the l - 1 boundary)
//   7. set a position to its current value, then set it twice more (delta 0, repeated updates)
//   8. n = 2e5, one update at position n and the sum [n, n]: the last cell of the tree
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

struct Query { int type; long long x, y; };

void print(const vector<long long> &a, const vector<Query> &qs) {
    cout << a.size() << ' ' << qs.size() << '\n';
    for (size_t i = 0; i < a.size(); ++i) cout << a[i] << (i + 1 < a.size() ? ' ' : '\n');
    for (auto [t, x, y] : qs) cout << t << ' ' << x << ' ' << y << '\n';
}

Query randomQuery(int n, long long maxv) {
    if (rnd(0, 1)) return {1, rnd(1, n), rnd(1, maxv)};
    long long l = rnd(1, n), r = rnd(1, n);
    if (l > r) swap(l, r);
    return {2, l, r};
}

bool edge(int c) {
    switch (c) {
        case 1: print({7}, {{2, 1, 1}}); return true;
        case 2: print({5}, {{1, 1, 7}, {2, 1, 1}}); return true;
        case 3: print({1000000000, 1000000000, 1000000000, 1000000000}, {{2, 1, 4}, {2, 2, 3}}); return true;
        case 4: print({2, 1, 3, 4, 5, 1, 2, 6}, {{2, 1, 7}, {1, 5, 8}, {2, 1, 7}, {2, 3, 7}}); return true;
        case 5: {
            vector<long long> a;
            for (int i = 1; i <= 16; ++i) a.push_back(i * i);
            vector<Query> qs;
            for (int r = 1; r <= 16; ++r) qs.push_back({2, 1, r});
            print(a, qs);
            return true;
        }
        case 6: {
            vector<long long> a = {4, 8, 15, 16, 23, 42, 9};
            vector<Query> qs;
            for (int k = 1; k <= 7; ++k) qs.push_back({2, k, k});
            print(a, qs);
            return true;
        }
        case 7: print({3, 3, 3, 3}, {{1, 2, 3}, {2, 1, 4}, {1, 2, 10}, {1, 2, 1}, {2, 2, 2}, {2, 1, 4}}); return true;
        case 8: {
            vector<long long> a(200000, 1);
            print(a, {{1, 200000, 1000000000}, {2, 200000, 200000}, {2, 1, 200000}});
            return true;
        }
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<long long> a;
    vector<Query> qs;
    if (mode == "max") {
        const int n = 200000, q = 200000;
        int shape = seed % 3;
        for (int i = 0; i < n; ++i) a.push_back(shape == 2 ? 1000000000 : rnd(1, 1000000000));
        for (int i = 0; i < q; ++i) {
            if (shape == 0) qs.push_back(randomQuery(n, 1000000000));
            else if (shape == 1) qs.push_back(i % 2 ? Query{2, 1, n} : Query{1, 1, rnd(1, 1000000000)});
            else qs.push_back({2, rnd(1, 10), rnd(n - 10, n)});
        }
    } else {
        int n = rnd(1, 12), q = rnd(1, 12);
        long long maxv = rnd(0, 3) ? 9 : 1000000000;
        for (int i = 0; i < n; ++i) a.push_back(rnd(1, maxv));
        for (int i = 0; i < q; ++i) qs.push_back(randomQuery(n, maxv));
    }
    print(a, qs);
    return 0;
}
