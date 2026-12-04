// Problem: Rational Approximation
// Judge: Library Checker
// Source URL: https://judge.yosupo.jp/problem/rational_approximation
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/continued-fractions-stern-brocot/rational-approximation/
// Limits: T <= 10^5 cases, 1 <= N, x, y <= 10^9 (x/y may be unreduced); among reduced a/b with 1 <= a, b <= N
//         print the largest <= x/y (0 1 if none) and the smallest >= x/y (1 0 if none). TL 5 s.
// Idea: walk the Stern-Brocot tree toward x/y from the bounds 0/1, 1/0, one maximal run per direction:
//       k = min(crossing limit, box limit); stop when both runs are empty, the mediant then leaves the box.
//       O(log N) per case; products up to 10^18 fit in long long, __int128 keeps the code safe to 10^18.

#include <algorithm>
#include <cstdio>
#include <utility>

using namespace std;

using i128 = __int128;

struct Frac {
    long long p, q;
};
Frac step(Frac a, long long k, Frac b) { return {a.p + k * b.p, a.q + k * b.q}; }
int cmp(Frac a, Frac b) {
    i128 l = (i128)a.p * b.q, r = (i128)b.p * a.q;
    return l < r ? -1 : (l > r ? 1 : 0);
}

pair<Frac, Frac> best_bounds(long long x, long long y, long long max_p, long long max_q) {
    Frac target = {x, y}, lo = {0, 1}, hi = {1, 0};
    auto fits = [&](Frac f, Frac d) {
        long long k = 2'000'000'000'000'000'000;
        if (d.p > 0) k = min(k, (max_p - f.p) / d.p);
        if (d.q > 0) k = min(k, (max_q - f.q) / d.q);
        return max(k, 0LL);
    };
    while (true) {
        i128 num = (i128)x * lo.q - (i128)lo.p * y, den = (i128)hi.p * y - (i128)x * hi.q;
        long long k1 = (long long)min<i128>(num / den, fits(lo, hi));
        lo = step(lo, k1, hi);
        if (cmp(lo, target) == 0) return {lo, lo};
        num = (i128)hi.p * y - (i128)x * hi.q, den = (i128)x * lo.q - (i128)lo.p * y;
        long long k2 = (long long)min<i128>(num / den, fits(hi, lo));
        hi = step(hi, k2, lo);
        if (cmp(hi, target) == 0) return {hi, hi};
        if (k1 == 0 && k2 == 0) return {lo, hi};
    }
}

int main() {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    while (t--) {
        long long n, x, y;
        scanf("%lld %lld %lld", &n, &x, &y);
        auto [lo, hi] = best_bounds(x, y, n, n);
        printf("%lld %lld %lld %lld\n", lo.p, lo.q, hi.p, hi.q);
    }
    return 0;
}
