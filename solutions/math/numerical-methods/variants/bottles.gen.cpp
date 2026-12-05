// Test generator for Kattis bottles (Curvy Little Bottles): test cases of three lines "n", "a0 .. an", "xlow xhigh inc"
// until the end of the file. Every case keeps the statement's guarantees: 0 <= n <= 10, |a_i| <= 100, a_n != 0,
// -100 <= xlow < xhigh <= 100 with xhigh - xlow > 0.1, 1 <= inc <= 500, P > 0 on the interval, volume <= 1000,
// no mark within 0.01 of the top (we keep 0.02), rounded marks at least 0.05 apart.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  1-3 random cases (degree <= 4, coefficients with up to 4 decimals)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    300 cases; by seed % 3: random degree <= 10; degree 10 near x = 0; narrow necks (P near 0.15)
// Edge cases:
//   1. the statement sample (four cases: a cone twice, the second with "insufficient volume", two cylinders)
//   2. n = 0 (cylinders) with marks well inside, and inc = 500 on a 1000-volume cylinder (one mark at the middle)
//   3. insufficient volume: inc just above the volume, and a thin bottle with inc = 1 and volume < 1
//   4. more than 8 possible marks (only the first 8 are printed): inc = 1 and inc = 3 on long bottles
//   5. degree 10 on [-1, 1]: P = 1.5 + 0.4 x^10 and a wiggly polynomial
//   6. a narrow neck: P = 0.15 + x^2 on [-2, 2] (V' = pi P^2 is tiny in the middle: Newton must keep its bracket)
//   7. the interval entirely at negative x, and xhigh - xlow just above 0.1
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;
typedef long double ld;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }
struct Case { vector<double> a; double xl, xh; int inc; };

const ld PI = acosl(-1.0L);
ld P(const vector<double>& a, ld x) { ld r = 0; for (int i = (int)a.size() - 1; i >= 0; --i) r = r * x + a[i]; return r; }
ld V(const vector<double>& a, ld xl, ld t) {           // exact pi * integral of P^2 over [xl, xl + t]
    int n = (int)a.size() - 1;
    vector<ld> q(2 * n + 1, 0);
    for (int i = 0; i <= n; ++i) for (int j = 0; j <= n; ++j) q[i + j] += (ld)a[i] * a[j];
    auto F = [&](ld x) { ld r = 0; for (int i = 2 * n; i >= 0; --i) r = r * x + q[i] / (i + 1); return r * x; };
    return PI * (F(xl + t) - F(xl));
}
// Statement guarantees, checked on the printed (rounded) numbers.
bool valid(const Case& c) {
    int n = (int)c.a.size() - 1;
    if (n < 0 || n > 10 || c.a[n] == 0) return false;
    for (double v : c.a) if (fabs(v) > 100) return false;
    if (!(c.xl >= -100 && c.xh <= 100 && c.xh - c.xl > 0.1 && c.inc >= 1 && c.inc <= 500)) return false;
    for (int i = 0; i <= 4000; ++i) if (P(c.a, c.xl + (c.xh - c.xl) * i / 4000) <= 0.05L) return false;
    ld H = c.xh - c.xl, total = V(c.a, c.xl, H);
    if (total > 1000) return false;
    ld prev = -1;
    for (int k = 1; k <= 8 && k * c.inc <= total; ++k) {
        ld lo = 0, hi = H;
        for (int it = 0; it < 200; ++it) { ld m = (lo + hi) / 2; (V(c.a, c.xl, m) < k * c.inc ? lo : hi) = m; }
        if (H - lo < 0.02L) return false;                        // too close to the top
        if (prev >= 0 && roundl(lo * 100) - roundl(prev * 100) < 5) return false;
        prev = lo;
    }
    for (int k = 1; k <= 9; ++k) if (fabsl(total - k * c.inc) < 0.05L) return false;   // mark count is clear-cut
    return true;
}
double dec(double v, int digits) { double s = pow(10.0, digits); return round(v * s) / s; }
Case random_case(int maxdeg, double span, double width, double neck) {
    for (;;) {
        Case c;
        int n = (int)rnd(0, maxdeg);
        double xl = dec((double)rnd(-1000000, 1000000) / 1000000 * span, 2);
        double w = dec(0.11 + (double)rnd(0, 1000000) / 1000000 * width, 2);
        c.xl = xl, c.xh = dec(xl + w, 2);
        if (c.xh > 100) continue;
        double big = max({fabs(c.xl), fabs(c.xh), 1.0});
        c.a.assign(n + 1, 0);
        for (int i = 1; i <= n; ++i) c.a[i] = dec((double)rnd(-1000000, 1000000) / 1000000 * 2 / pow(big, i) * (1 + n), 4);
        if (n > 0 && c.a[n] == 0) c.a[n] = pow(10.0, -4) * (rnd(0, 1) ? 1 : -1);
        ld mn = 1e30;
        for (int i = 0; i <= 400; ++i) mn = min(mn, P(c.a, c.xl + (c.xh - c.xl) * i / 400));
        c.a[0] = dec(c.a[0] - (double)mn + neck + (double)rnd(0, 1000000) / 1000000 * 2, 4);
        ld total = V(c.a, c.xl, c.xh - c.xl);
        if (total > 1000 || total < 0.5) continue;
        c.inc = (int)rnd(1, (long long)min<ld>(500, total * 1.3L) + 1);
        if (c.inc > 500) c.inc = 500;
        if (valid(c)) return c;
    }
}
void print(const vector<Case>& cs) {
    for (auto& c : cs) {
        printf("%d\n", (int)c.a.size() - 1);
        for (size_t i = 0; i < c.a.size(); ++i) printf("%s%.10g", i ? " " : "", c.a[i]);
        printf("\n%.10g %.10g %d\n", c.xl, c.xh, c.inc);
    }
}
bool edge(int k) {
    vector<Case> cs;
    switch (k) {
        case 1: cs = {{{4.0, -0.25}, 0.0, 12.0, 25}, {{4.0, -0.25}, 0.0, 12.0, 300},
                      {{1.7841241161782}, 5.0, 10.0, 20}, {{1.0}, 0.0, 10.0, 10}}; break;
        case 2: cs = {{{1.0}, 0.0, 10.0, 7}, {{2.0}, -3.0, 4.0, 500}, {{0.5}, 1.0, 9.0, 1}}; break;
        case 3: cs = {{{1.0}, 0.0, 10.0, 32}, {{0.3}, 0.0, 3.0, 1}}; break;
        case 4: cs = {{{1.0, 0.02}, 0.0, 20.0, 1}, {{2.0}, 0.0, 70.0, 3}}; break;
        case 5: cs = {{{1.5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.4}, -1.0, 1.0, 2},
                      {{2.0, 0.3, -0.5, 0.2, 0.1, -0.05, 0.02, 0.01, -0.01, 0.005, 0.002}, -1.0, 1.0, 3}}; break;
        case 6: cs = {{{0.15, 0, 1}, -2.0, 2.0, 5}, {{0.15, 0, 1}, -2.0, 2.0, 6}}; break;
        case 7: cs = {{{2.0, 0.01}, -100.0, -95.0, 7}, {{1.0}, -50.0, -49.89, 1}, {{4.0}, 99.0, 99.11, 3}}; break;
        default: return false;
    }
    for (auto& c : cs) if (!valid(c)) { fprintf(stderr, "edge %d breaks a guarantee\n", k); exit(1); }
    print(cs);
    return true;
}
int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed * 1000003ULL + 17);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<Case> cs;
    if (mode == "max") {
        for (int i = 0; i < 300; ++i) {
            if (seed % 3 == 0) cs.push_back(random_case(10, 60, 30, 0.2));
            else if (seed % 3 == 1) cs.push_back(random_case(10, 0.5, 2, 0.2));
            else cs.push_back(random_case(4, 2, 4, 0.1));
        }
    } else {
        int t = (int)rnd(1, 3);
        for (int i = 0; i < t; ++i) cs.push_back(random_case(4, 10, 8, 0.2));
    }
    print(cs);
    return 0;
}
