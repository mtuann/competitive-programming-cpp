// Template: check a divide-and-conquer recurrence numerically
// Signal: you derived T(n) = a T(n / b) + f(n) for your recursion and want to confirm the bound g(n)
//         before trusting it (or before asking whether an n log^2 n plan fits the time limit).
// Assumes: the subproblem size is floor(n * num / den) with num < den (n / b is num = 1, den = b);
//          T(n) = 1 for n <= 1. Sizes up to about 2^60 / num.
// Exposes:
//   Recurrence{a, num, den, f}.T(n)     value of the recurrence (long double), memoized
//   growth_ratio(rec, g, n)             T(n) / g(n); it settles to a constant exactly when T = Theta(g)
//   merge_sort_moves(v, buf, l, r)      a real merge sort that counts element moves (one per level per
//                                       element), to compare the code with its recurrence
// Complexity: T(n) meets only O(log n) distinct sizes, so it is instant; merge_sort_moves is O(n log n).
// Main trap: a ratio that keeps growing (or shrinking) by a constant factor per doubling means the guess
//            is off by a polynomial factor; one that drifts slowly means a missing log factor.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/foundations/recurrences-master-theorem/

#include <cmath>
#include <cstdio>
#include <functional>
#include <map>
#include <vector>

using namespace std;

struct Recurrence {
    long double a;                       // number of recursive calls
    long long num, den;                  // each call gets floor(n * num / den) elements
    function<long double(long double)> f;  // work of one call besides its children
    map<long long, long double> memo = {};

    long double T(long long n) {
        if (n <= 1) return 1;
        auto it = memo.find(n);
        if (it != memo.end()) return it->second;
        long double r = a * T(n * num / den) + f((long double)n);
        return memo[n] = r;
    }
};

long double growth_ratio(Recurrence &rec, const function<long double(long double)> &g, long long n) {
    return rec.T(n) / g((long double)n);
}

// Merge sort on v[l, r) that counts how many elements are copied into the buffer: T(n) = 2 T(n/2) + n.
long long merge_sort_moves(vector<int> &v, vector<int> &buf, int l, int r) {
    if (r - l <= 1) return 0;
    int m = (l + r) / 2;
    long long moves = merge_sort_moves(v, buf, l, m) + merge_sort_moves(v, buf, m, r);
    int i = l, j = m, k = l;
    while (i < m || j < r) buf[k++] = (j == r || (i < m && v[i] <= v[j])) ? v[i++] : v[j++];
    for (k = l; k < r; ++k) v[k] = buf[k];
    return moves + (r - l);
}

int main() {
    auto lg = [](long double x) { return log2l(x); };
    // Merge sort: T(n) = 2 T(n/2) + n, guess n log n.
    Recurrence merge{2, 1, 2, [](long double n) { return n; }};
    // Karatsuba: T(n) = 3 T(n/2) + n, guess n^{log2 3}.
    Recurrence kara{3, 1, 2, [](long double n) { return n; }};
    for (int k = 10; k <= 30; k += 10) {
        long long n = 1LL << k;
        printf("n = 2^%d  merge: T/(n log n) = %.4Lf  karatsuba: T/n^1.585 = %.4Lf\n", k,
               growth_ratio(merge, [&](long double x) { return x * lg(x); }, n),
               growth_ratio(kara, [](long double x) { return powl(x, log2l(3)); }, n));
    }
    vector<int> v(1 << 10), buf(v.size());
    for (size_t i = 0; i < v.size(); ++i) v[i] = (int)((i * 7919) % 1024);
    printf("merge sort moves for n = 1024: %lld (n log2 n = %d)\n", merge_sort_moves(v, buf, 0, (int)v.size()), 1024 * 10);
    return 0;
}
