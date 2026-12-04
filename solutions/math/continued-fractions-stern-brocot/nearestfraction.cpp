// Problem: ABC333 G - Nearest Fraction
// Judge: AtCoder
// Source URL: https://atcoder.jp/contests/abc333/tasks/abc333_g
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/continued-fractions-stern-brocot/nearest-fraction/
// Limits: 0 < r < 1 with at most 18 decimal places, 1 <= N <= 10^10; among reduced p/q with 0 <= p <= q <= N
//         print the one closest to r, the smaller one on a tie.
// Idea: r = x / 10^d exactly. The Stern-Brocot walk with denominators <= N gives the neighbors lo <= r <= hi
//       (hi <= 1/1, so p <= q holds); the answer is the closer of the two. x * q reaches 10^18 * 10^10 = 10^28,
//       so every product is taken in __int128; the final comparison is small (both sides are at most 10^18).

#include <algorithm>
#include <iostream>
#include <string>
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
    string r;
    long long n;
    cin >> r >> n;
    string digits = r.substr(r.find('.') + 1);
    long long x = 0, y = 1;
    for (char c : digits) x = x * 10 + (c - '0'), y *= 10;  // r = x / y exactly, y <= 10^18
    auto [lo, hi] = best_bounds(x, y, n, n);
    // r - lo = A / (y lo.q), hi - r = B / (y hi.q); compare A * hi.q with B * lo.q (both <= y)
    i128 a = (i128)x * lo.q - (i128)lo.p * y, b = (i128)hi.p * y - (i128)x * hi.q;
    Frac ans = (a * hi.q <= b * lo.q) ? lo : hi;  // tie: the smaller fraction
    cout << ans.p << ' ' << ans.q << '\n';
    return 0;
}
