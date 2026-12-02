// Checks: closed forms of exact recurrences, every row of the page's contest table (T(n) / g(n) settles
// between n = 2^20 and 2^30), wrong guesses drift, and a real merge sort makes exactly the moves its
// recurrence predicts (also for n that are not powers of two).
#define main template_demo_main
#include "recurrence-check.cpp"
#undef main

#include <cassert>
#include <random>

int main() {
    auto lg = [](long double x) { return log2l(x); };
    using Fn = function<long double(long double)>;

    // 1) Exact closed forms for n = 2^k.
    Recurrence merge{2, 1, 2, [](long double n) { return n; }};
    Recurrence kara{3, 1, 2, [](long double n) { return n; }};
    Recurrence build{2, 1, 2, [](long double) { return 1.0L; }};
    for (int k = 0; k <= 40; ++k) {
        long long n = 1LL << k;
        assert(fabsl(merge.T(n) - (long double)n * (k + 1)) < 1e-6L * n * (k + 1));    // n log2 n + n
        assert(fabsl(kara.T(n) - (powl(3, k + 1) - powl(2, k + 1))) < 1e-9L * powl(3, k + 1));  // 3^{k+1} - 2^{k+1}
        assert(fabsl(build.T(n) - (2.0L * n - 1)) < 1e-9L * n);                          // 2n - 1 nodes
    }

    // 2) The contest table: T(n) / g(n) changes by less than 25% from 2^20 to 2^30.
    struct Row { Recurrence rec; Fn g; Fn wrong; };
    vector<Row> rows = {
        {{1, 1, 2, [](long double) { return 1.0L; }}, lg, [](long double) { return 1.0L; }},                     // binary search
        {{1, 2, 3, [](long double) { return 1.0L; }}, lg, [](long double) { return 1.0L; }},                     // ternary search
        {{2, 1, 2, [](long double) { return 1.0L; }}, [](long double n) { return n; }, lg},                      // segment tree build
        {{2, 1, 2, [](long double n) { return n; }}, [&](long double n) { return n * lg(n); }, [](long double n) { return n; }},  // merge sort
        {{2, 1, 2, [&](long double n) { return n * lg(n); }}, [&](long double n) { return n * lg(n) * lg(n); },
         [&](long double n) { return n * lg(n); }},                                                              // D&C with a sort inside
        {{3, 1, 2, [](long double n) { return n; }}, [](long double n) { return powl(n, log2l(3)); },
         [&](long double n) { return n * lg(n); }},                                                              // Karatsuba
        {{7, 1, 2, [](long double n) { return n * n; }}, [](long double n) { return powl(n, log2l(7)); },
         [](long double n) { return n * n * n; }},                                                               // Strassen
        {{1, 1, 2, [](long double n) { return n; }}, [](long double n) { return n; }, [&](long double n) { return n * lg(n); }},  // halving with linear work
        {{2, 1, 2, [&](long double n) { return n / lg(n); }}, [&](long double n) { return n * lg(lg(n)); },
         [&](long double n) { return n * lg(n); }},                                                              // the gap case
    };
    for (auto &row : rows) {
        long double r20 = growth_ratio(row.rec, row.g, 1LL << 20), r30 = growth_ratio(row.rec, row.g, 1LL << 30);
        assert(r30 / r20 > 0.8L && r30 / r20 < 1.25L);
        long double w20 = growth_ratio(row.rec, row.wrong, 1LL << 20), w30 = growth_ratio(row.rec, row.wrong, 1LL << 30);
        long double drift = w30 / w20;
        assert(drift > 1.3L || drift < 1 / 1.3L);
    }

    // 3) A real merge sort: moves(n) = moves(floor(n/2)) + moves(ceil(n/2)) + n, moves(1) = 0; n log2 n for 2^k.
    mt19937_64 rng(7);
    vector<long long> pred(2049, 0);
    for (int n = 2; n <= 2048; ++n) pred[n] = pred[n / 2] + pred[n - n / 2] + n;
    for (int n = 1; n <= 2048; ++n) {
        vector<int> v(n), buf(n);
        for (auto &x : v) x = (int)(rng() % 100);
        long long moves = merge_sort_moves(v, buf, 0, n);
        assert(moves == pred[n]);
        for (int i = 1; i < n; ++i) assert(v[i - 1] <= v[i]);
        if ((n & (n - 1)) == 0) assert(moves == (long long)n * __builtin_ctz(n));
    }
    puts("recurrence-check: all checks passed");
    return 0;
}
