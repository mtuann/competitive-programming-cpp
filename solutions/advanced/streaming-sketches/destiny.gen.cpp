// Test generator for Codeforces 840D Destiny: 1 <= n, q <= 3*10^5, 1 <= a_i <= n, 1 <= l <= r <= n, 2 <= k <= 5.
// Prints "n q", the array, then q lines "l r k".
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n <= 12, values in 1..min(n, A) with A random in 1..6 (often more distinct values than K = 4), random queries
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = q = 3*10^5; shape by seed % 4: 0 values 1..n uniform (answers mostly -1); 1 values in 1..5
//          (four or five candidates everywhere); 2 blocks of equal values of length 1..20; 3 a value at exactly
//          len / k + 1 positions in long ranges (planted), queries over the whole array
// Edge cases:
//   1. the first sample: 4 2 / 1 1 2 2 / 1 3 2 / 1 4 2
//   2. the second sample: 5 3 / 1 2 1 3 2 / 2 5 3 / 1 2 3 / 5 5 2
//   3. n = 1, query 1 1 k for every k
//   4. exactly len / k occurrences (not strictly more): the answer is -1
//   5. two values both above len / k: the smaller one is the answer
//   6. k = 5 with four values each at len / 5 + 1 in the range
//   7. all values equal
//   8. two halves without a common heavy value: a merge that keeps the K largest counts without subtracting drops 5
#include <algorithm>
#include <array>
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed * 1000003ULL + 77);
    vector<int> a;
    vector<array<int, 3>> qs;
    if (mode == "edge") {
        switch (seed) {
            case 1: a = {1, 1, 2, 2}; qs = {{1, 3, 2}, {1, 4, 2}}; break;
            case 2: a = {1, 2, 1, 3, 2}; qs = {{2, 5, 3}, {1, 2, 3}, {5, 5, 2}}; break;
            case 3: a = {1}; qs = {{1, 1, 2}, {1, 1, 3}, {1, 1, 4}, {1, 1, 5}}; break;
            case 4: a = {3, 1, 3, 2, 2, 1}; qs = {{1, 6, 3}, {1, 4, 2}, {1, 6, 2}, {2, 5, 2}}; break;
            case 5: a = {4, 2, 4, 2, 1, 4, 2, 2, 4}; qs = {{1, 7, 3}, {1, 7, 4}, {2, 4, 3}, {2, 9, 3}, {1, 9, 4}, {3, 9, 3}, {1, 8, 3}, {4, 9, 4}}; break;
            case 6: a = {1, 2, 3, 4, 1, 2, 3, 4, 1, 2, 3, 4, 5, 5}; qs = {{1, 12, 5}, {1, 14, 5}, {2, 13, 5}, {1, 14, 4}}; break;
            case 7: a.assign(9, 6); qs = {{1, 9, 2}, {3, 3, 5}, {2, 8, 5}}; break;
            case 8: a = {4, 3, 4, 1, 4, 2, 5, 1, 5, 1, 5, 2, 5, 3, 3, 2}; qs = {{1, 16, 5}}; break;
            default: return 3;
        }
    } else if (mode == "max") {
        int n = 300000, q = 300000, shape = seed % 4;
        a.resize(n);
        if (shape == 0) for (int& x : a) x = rnd(1, n);
        else if (shape == 1) for (int& x : a) x = rnd(1, 5);
        else if (shape == 2) for (int i = 0; i < n;) { int len = rnd(1, 20), v = rnd(1, n); for (int j = 0; j < len && i < n; ++j) a[i++] = v; }
        else {
            for (int& x : a) x = rnd(1, n);
            for (int i = 0; i < n; i += 5) a[i] = 7;  // value 7 at exactly every 5th position: n / 5 copies
            a[1] = 7;  // one more: strictly above n / 5 on the whole array
        }
        for (int i = 0; i < q; ++i) {
            int l = rnd(1, n), r = rnd(1, n);
            if (l > r) swap(l, r);
            if (shape == 3 && i % 2) l = 1, r = n;
            qs.push_back({l, r, (int)rnd(2, 5)});
        }
    } else {
        int n = rnd(1, 12), alpha = min(n, (int)rnd(1, 6)), q = rnd(1, 8);
        for (int i = 0; i < n; ++i) a.push_back(rnd(1, alpha));
        for (int i = 0; i < q; ++i) {
            int l = rnd(1, n), r = rnd(1, n);
            if (l > r) swap(l, r);
            qs.push_back({l, r, (int)rnd(2, 5)});
        }
    }
    printf("%d %d\n", (int)a.size(), (int)qs.size());
    for (size_t i = 0; i < a.size(); ++i) printf(i ? " %d" : "%d", a[i]);
    printf("\n");
    for (auto& [l, r, k] : qs) printf("%d %d %d\n", l, r, k);
    return 0;
}
