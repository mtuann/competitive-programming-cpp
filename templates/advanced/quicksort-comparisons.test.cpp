// Tests for quicksort-comparisons.cpp:
//  1. quicksort_count sorts and returns at most n(n-1)/2 comparisons (random permutations, n <= 60);
//  2. the exact distribution of C_n (recurrence C_n = n - 1 + C_L + C_{n-1-L}, L uniform) has the mean and
//     variance of the closed forms, for n <= 40;
//  3. the pair lemma: ranks i < j are compared with probability exactly 2 / (j - i + 1) (all pivot choices
//     enumerated with their probabilities, n <= 7);
//  4. Markov and Chebyshev hold on the exact distributions; Chernoff holds on exact binomial tails;
//  5. the birthday bounds bracket the exact probability 1 - prod (1 - i / M);
//  6. the empirical mean of quicksort_count is within 4 standard errors of E[C_n].
#define main template_demo_main
#include "quicksort-comparisons.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <map>
#include <numeric>

static mt19937_64 trng(20261203);

// Exact distribution of C_n as (count -> probability), long double.
static map<int, long double> dist_memo[41];
static bool done_memo[41];
const map<int, long double> &dist(int n) {
    if (done_memo[n]) return dist_memo[n];
    map<int, long double> d;
    if (n <= 1) d[0] = 1;
    else
        for (int L = 0; L < n; ++L)
            for (auto [x, px] : dist(L))
                for (auto [y, py] : dist(n - 1 - L)) d[n - 1 + x + y] += px * py / n;
    done_memo[n] = true;
    return dist_memo[n] = d;
}

// P(rank i and rank j are compared) when quicksort runs on the ranks lo..hi (inclusive), exact.
long double pair_prob(int lo, int hi, int i, int j) {
    if (i < lo || j > hi || hi - lo < 1) return 0;
    long double s = 0;
    int size = hi - lo + 1;
    for (int p = lo; p <= hi; ++p) {
        if (p == i || p == j) s += 1.0L / size;                  // the pivot is compared with every other
        else if (p < i) s += pair_prob(p + 1, hi, i, j) / size;  // both stay on the right of the pivot
        else if (p > j) s += pair_prob(lo, p - 1, i, j) / size;  // both stay on the left
        // i < p < j: separated, never compared
    }
    return s;
}

int main() {
    // 1. sorting and the trivial bound.
    for (int t = 0; t < 2000; ++t) {
        int n = (int)(trng() % 61);
        vector<int> a(n);
        iota(a.begin(), a.end(), 0);
        shuffle(a.begin(), a.end(), trng);
        long long c = quicksort_count(a, 0, n, trng);
        assert(is_sorted(a.begin(), a.end()));
        assert(c >= 0 && c <= (long long)n * (n - 1) / 2);
        if (n >= 2) assert(c >= n - 1);
    }
    // 2. mean and variance of the exact distribution.
    for (int n = 0; n <= 40; ++n) {
        long double mu = 0, m2 = 0, total = 0;
        for (auto [c, p] : dist(n)) mu += c * p, m2 += (long double)c * c * p, total += p;
        assert(fabsl(total - 1) < 1e-12L);
        assert(fabsl(mu - expected_comparisons(n)) < 1e-9L);
        assert(fabsl((m2 - mu * mu) - variance_comparisons(n)) < 1e-6L * max(1.0L, (long double)n * n));
    }
    assert(fabsl(expected_comparisons(5) - 7.4L) < 1e-12L);
    assert(fabsl(variance_comparisons(5) - 1.84L) < 1e-12L);
    // 3. the pair lemma.
    for (int n = 2; n <= 7; ++n)
        for (int i = 1; i <= n; ++i)
            for (int j = i + 1; j <= n; ++j) assert(fabsl(pair_prob(1, n, i, j) - 2.0L / (j - i + 1)) < 1e-12L);
    // 4a. Markov and Chebyshev on the exact distributions.
    for (int n = 2; n <= 40; ++n) {
        long double mu = expected_comparisons(n), var = variance_comparisons(n);
        for (auto [a, pa] : dist(n)) {
            long double tail = 0, two = 0;
            for (auto [c, p] : dist(n)) {
                if (c >= a) tail += p;
                if (fabsl(c - mu) >= fabsl(a - mu)) two += p;
            }
            if (a > 0) assert(tail <= markov(mu, a) + 1e-12L);
            if (fabsl(a - mu) > 1e-9L) assert(two <= chebyshev(var, fabsl(a - mu)) + 1e-12L);
        }
    }
    // 4b. Chernoff on exact binomial tails Bin(N, q).
    for (int N : {10, 50, 200})
        for (long double q : {0.1L, 0.3L, 0.5L}) {
            vector<long double> pmf(N + 1);
            for (int k = 0; k <= N; ++k)
                pmf[k] = expl(lgammal(N + 1) - lgammal(k + 1) - lgammal(N - k + 1) + k * logl(q) + (N - k) * log1pl(-q));
            long double mu = N * q;
            for (int k = (int)ceill(mu) + 1; k <= N; ++k) {
                long double tail = 0;
                for (int x = k; x <= N; ++x) tail += pmf[x];
                assert(tail <= chernoff_upper(mu, k / mu - 1) + 1e-12L);
            }
        }
    // 5. birthday bounds.
    for (long double M : {365.0L, 1e4L, 1e6L})
        for (long double m : {2.0L, 10.0L, 23.0L, 100.0L, 1000.0L}) {
            if (m > M) continue;
            long double none = 1;
            for (int i = 1; i < m; ++i) none *= 1 - i / M;
            long double exact = 1 - none;
            assert(birthday_lower(m, M) <= exact + 1e-12L && exact <= birthday_upper(m, M) + 1e-12L);
        }
    assert(fabsl(1 - expl(-23.0L * 22 / 730) - 0.500) < 0.01L);   // 23 people: about one half
    // 6. empirical mean.
    for (int n : {10, 100, 1000}) {
        const int runs = 400;
        long double s = 0;
        for (int r = 0; r < runs; ++r) {
            vector<int> a(n);
            iota(a.begin(), a.end(), 0);
            s += quicksort_count(a, 0, n, trng);
        }
        long double se = sqrtl(variance_comparisons(n) / runs);
        assert(fabsl(s / runs - expected_comparisons(n)) <= 4 * se);
    }
    puts("quicksort-comparisons: all tests passed");
    return 0;
}
