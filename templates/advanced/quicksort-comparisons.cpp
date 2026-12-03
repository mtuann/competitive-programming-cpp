// Template: randomized quicksort that counts its comparisons, with the exact expectation and the tail bounds
// Signal: you claim "expected O(n log n)" or "fails with probability at most p" and want to check the number
//         (the expectation, the variance, a Markov / Chebyshev / Chernoff / birthday bound) before relying on it.
// Assumes: 0-based vector a, sorted range [lo, hi), distinct values (the analysis counts one comparison of the
//          pivot with every other element of its range); the generator is seeded once, outside the hot loop.
// Exposes:
//   quicksort_count(a, lo, hi, rng)   sorts a[lo, hi), returns the number of comparisons with the pivot
//   expected_comparisons(n)           exact E[C_n] = 2(n+1)H_n - 4n
//   variance_comparisons(n)           exact Var[C_n] = 7n^2 - 4(n+1)^2 H_n^(2) - 2(n+1)H_n + 13n (Knuth)
//   markov(mean, a)                   P(X >= a) <= mean / a              (X >= 0)
//   chebyshev(var, t)                 P(|X - mean| >= t) <= var / t^2
//   chernoff_upper(mu, delta)         P(X >= (1 + delta) mu) <= (e^delta / (1 + delta)^(1 + delta))^mu
//                                     (X a sum of independent 0/1 variables, mu = E[X])
//   birthday_upper(m, M), birthday_lower(m, M)   bounds on P(two of m uniform values in [0, M) are equal)
// Complexity: quicksort_count expected O(n log n) time, O(n) worst-case recursion depth (expected O(log n));
//             the rest O(n) or O(1).
// Main trap: an expectation is not a guarantee: E[C_n] is about 1.39 n log2 n, but a single run can be larger;
//            only a tail bound says how likely that is.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/advanced/probabilistic-analysis-tail-bounds/

#include <chrono>
#include <cmath>
#include <cstdio>
#include <random>
#include <utility>
#include <vector>

using namespace std;

long long quicksort_count(vector<int> &a, int lo, int hi, mt19937_64 &rng) {
    if (hi - lo <= 1) return 0;
    int p = lo + (int)(rng() % (hi - lo));        // uniform random pivot position
    swap(a[p], a[hi - 1]);
    int pivot = a[hi - 1], m = lo;
    for (int i = lo; i < hi - 1; ++i)             // hi - lo - 1 comparisons with the pivot
        if (a[i] < pivot) swap(a[i], a[m++]);
    swap(a[m], a[hi - 1]);                        // the pivot is final at m; it is never compared again
    return (hi - lo - 1) + quicksort_count(a, lo, m, rng) + quicksort_count(a, m + 1, hi, rng);
}

long double harmonic(int n, int power = 1) {
    long double h = 0;
    for (int i = n; i >= 1; --i) h += 1.0L / powl((long double)i, power);   // small terms first
    return h;
}

long double expected_comparisons(int n) { return 2.0L * (n + 1) * harmonic(n) - 4.0L * n; }

long double variance_comparisons(int n) {
    long double N = n;
    return 7 * N * N - 4 * (N + 1) * (N + 1) * harmonic(n, 2) - 2 * (N + 1) * harmonic(n) + 13 * N;
}

long double markov(long double mean, long double a) { return min(1.0L, mean / a); }
long double chebyshev(long double var, long double t) { return min(1.0L, var / (t * t)); }
long double chernoff_upper(long double mu, long double delta) {
    return min(1.0L, expl(mu * (delta - (1 + delta) * log1pl(delta))));
}
long double birthday_upper(long double m, long double M) { return min(1.0L, m * (m - 1) / (2 * M)); }
long double birthday_lower(long double m, long double M) { return 1 - expl(-m * (m - 1) / (2 * M)); }

int main() {
    mt19937_64 rng(chrono::steady_clock::now().time_since_epoch().count());
    const int n = 100000, runs = 20;
    long double mu = expected_comparisons(n), sd = sqrtl(variance_comparisons(n));
    long long worst = 0;
    for (int r = 0; r < runs; ++r) {
        vector<int> a(n);
        for (int i = 0; i < n; ++i) a[i] = i;       // sorted input: the worst case for a fixed first pivot
        worst = max(worst, quicksort_count(a, 0, n, rng));
    }
    printf("n = %d: E[C] = %.0Lf, sd = %.0Lf, largest of %d runs = %lld\n", n, mu, sd, runs, worst);
    printf("Markov    P(C >= 2E)        <= %.3Lf\n", markov(mu, 2 * mu));
    printf("Chebyshev P(|C - E| >= E/2) <= %.2Le\n", chebyshev(sd * sd, mu / 2));
    printf("birthday  m = 1e5 values mod 1e9+7: P(collision) in [%.3Lf, %.3Lf]\n",
           birthday_lower(1e5L, 1e9L + 7), birthday_upper(1e5L, 1e9L + 7));
    return 0;
}
