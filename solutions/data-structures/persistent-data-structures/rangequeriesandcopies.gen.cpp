// Test generator for CSES 1737 Range Queries and Copies (1 <= n, q <= 2 * 10^5, 1 <= t_i, x <= 10^9,
// 1 <= a <= b <= n; k names an existing array).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n q, the array, then q queries.
//   small  1 <= n <= 8, 1 <= q <= 14, values 1..9 (readable), every query type, k any existing array
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = q = 2 * 10^5, values up to 10^9, shape by seed % 5: 0 random mix; 1 only updates on random arrays
//          then one sum (most nodes: 19 per update); 2 copies of array 1 first (10^5 arrays), then updates and
//          sums on random arrays; 3 a chain: copy the newest array, update it, sum it (deepest version history);
//          4 sums only over the whole range of values 10^9 (largest answers, 2 * 10^14)
// Edge cases:
//   1. the CSES sample
//   2. n = 1: copies and updates of one cell
//   3. update a copy, then sum the original: the original must not change (no shared writes)
//   4. update the original after copying it: the copy must not change
//   5. a copy of a copy, each updated at the same position
//   6. the same position updated many times in one array, sums between the updates
//   7. sums of single cells a = b at both ends, and of the whole range
//   8. values 10^9: a sum over 5 cells exceeds 2^31 (int overflow)
//   9. queries on array k > 1 that was copied before any update of array 1 and never updated itself
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

struct Q {
    int t, k;
    long long a = 0, b = 0;  // t = 1: position, value; t = 2: l, r; t = 3: unused
};
void print(const vector<long long>& v, const vector<Q>& qs) {
    cout << v.size() << ' ' << qs.size() << '\n';
    for (size_t i = 0; i < v.size(); ++i) cout << v[i] << (i + 1 < v.size() ? ' ' : '\n');
    for (auto& q : qs) {
        if (q.t == 3) cout << "3 " << q.k << '\n';
        else cout << q.t << ' ' << q.k << ' ' << q.a << ' ' << q.b << '\n';
    }
}

bool edge(int k) {
    switch (k) {
        case 1: print({2, 3, 1, 2, 5}, {{3, 1}, {2, 1, 1, 5}, {2, 2, 1, 5}, {1, 2, 2, 5}, {2, 1, 1, 5}, {2, 2, 1, 5}}); return true;
        case 2: print({7}, {{3, 1}, {1, 2, 1, 9}, {2, 1, 1, 1}, {2, 2, 1, 1}, {3, 2}, {1, 1, 1, 1}, {2, 3, 1, 1}, {2, 1, 1, 1}}); return true;
        case 3: print({1, 2, 3, 4}, {{3, 1}, {1, 2, 3, 100}, {2, 1, 1, 4}, {2, 2, 1, 4}, {2, 1, 3, 3}}); return true;
        case 4: print({1, 2, 3, 4}, {{3, 1}, {1, 1, 4, 100}, {2, 2, 1, 4}, {2, 1, 1, 4}, {2, 2, 4, 4}}); return true;
        case 5: print({5, 5, 5}, {{3, 1}, {1, 2, 2, 1}, {3, 2}, {1, 3, 2, 9}, {2, 1, 1, 3}, {2, 2, 1, 3}, {2, 3, 1, 3}}); return true;
        case 6: print({1, 1, 1, 1, 1, 1}, {{1, 1, 4, 2}, {2, 1, 1, 6}, {1, 1, 4, 3}, {2, 1, 4, 4}, {1, 1, 4, 1}, {2, 1, 3, 5}}); return true;
        case 7: print({4, 8, 15, 16, 23, 42}, {{2, 1, 1, 1}, {2, 1, 6, 6}, {2, 1, 1, 6}, {3, 1}, {1, 2, 6, 1}, {2, 2, 6, 6}, {2, 2, 1, 6}}); return true;
        case 8: print({1000000000, 1000000000, 1000000000, 1000000000, 1000000000}, {{2, 1, 1, 5}, {3, 1}, {1, 2, 3, 1}, {2, 2, 1, 5}, {2, 1, 2, 4}}); return true;
        case 9: print({3, 1, 4, 1, 5}, {{3, 1}, {3, 1}, {1, 1, 1, 9}, {2, 3, 1, 5}, {2, 2, 1, 2}, {2, 1, 1, 2}}); return true;
    }
    return false;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    ios::sync_with_stdio(false);
    if (mode == "max") {
        const int n = 200000, q = 200000;
        int shape = (int)(seed % 5);
        long long hi = shape == 4 ? 1000000000 : (long long)1e9;
        vector<long long> v(n);
        for (auto& x : v) x = shape == 4 ? hi : rnd(1, hi);
        vector<Q> qs;
        int arrays = 1;
        auto range = [&](int k) {
            long long l = rnd(1, n), r = rnd(1, n);
            if (l > r) swap(l, r);
            return Q{2, k, l, r};
        };
        for (int i = 0; i < q; ++i) {
            if (shape == 0) {
                int t = (int)rnd(1, 3), k = (int)rnd(1, arrays);
                if (t == 1) qs.push_back({1, k, rnd(1, n), rnd(1, hi)});
                else if (t == 2) qs.push_back(range(k));
                else qs.push_back({3, k}), ++arrays;
            } else if (shape == 1) {
                if (i + 1 == q) qs.push_back({2, 1, 1, n});
                else qs.push_back({1, 1, rnd(1, n), rnd(1, hi)});
            } else if (shape == 2) {
                if (i < q / 2) qs.push_back({3, 1}), ++arrays;
                else if (i % 2) qs.push_back({1, (int)rnd(1, arrays), rnd(1, n), rnd(1, hi)});
                else qs.push_back(range((int)rnd(1, arrays)));
            } else if (shape == 3) {
                if (i % 3 == 0) qs.push_back({3, arrays}), ++arrays;
                else if (i % 3 == 1) qs.push_back({1, arrays, rnd(1, n), rnd(1, hi)});
                else qs.push_back(range(arrays));
            } else {
                qs.push_back({2, 1, 1, n});
            }
        }
        print(v, qs);
        return 0;
    }
    int n = (int)rnd(1, 8), q = (int)rnd(1, 14);
    vector<long long> v(n);
    for (auto& x : v) x = rnd(1, 9);
    vector<Q> qs;
    int arrays = 1;
    for (int i = 0; i < q; ++i) {
        int t = (int)rnd(1, 3), k = (int)rnd(1, arrays);
        if (t == 1) qs.push_back({1, k, rnd(1, n), rnd(1, 9)});
        else if (t == 2) {
            long long l = rnd(1, n), r = rnd(1, n);
            if (l > r) swap(l, r);
            qs.push_back({2, k, l, r});
        } else qs.push_back({3, k}), ++arrays;
    }
    print(v, qs);
    return 0;
}
