// Test generator for VNOJ VOTELPH (Ba Na): N <= 2000 parabolas a x^2 + b x + c with -10 <= a < 0,
// -1000 <= b, c <= 1000; Q <= 500000 segments -1000 <= L <= R <= 1000; every number has at most
// 2 digits after the decimal point.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  N <= 5, Q <= 8; by seed % 3: vertices and segments in [-10, 10], or the full ranges,
//          or integer coefficients printed without a decimal point
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = 2000, Q = 500000, full ranges; by seed % 2: random, or a near-flat a = -0.01 with
//          vertices spread over [-1000, 1000] (every grid walk runs its full length)
// Edge cases:
//   1. the statement sample (answers 7.00, 6.00, 2.25)
//   2. N = 1, L = R (a single point)
//   3. L = R = -1000 and L = R = 1000 (the grid ends)
//   4. L = -1000, R = 1000 (every vertex inside)
//   5. a vertex exactly at L and exactly at R (b = -2 a x)
//   6. vertices far outside the range (a = -0.01, b = +-1000: vertex at +-50000)
//   7. extreme values: a = -10, b = +-1000, c = +-1000 at x = +-1000 (answers near -1.2e7)
//   8. numbers printed with 0 or 1 decimals, and "-0.5" style values
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

// v100 = value * 100; style 0: always 2 decimals, 1: shortest form (no trailing zeros)
string fmt(long long v100, int style = 0) {
    string sign = v100 < 0 ? "-" : "";
    long long a = llabs(v100);
    char buf[64];
    if (style == 1) {
        if (a % 100 == 0) snprintf(buf, sizeof buf, "%lld", a / 100);
        else if (a % 10 == 0) snprintf(buf, sizeof buf, "%lld.%lld", a / 100, (a % 100) / 10);
        else snprintf(buf, sizeof buf, "%lld.%02lld", a / 100, a % 100);
    } else {
        snprintf(buf, sizeof buf, "%lld.%02lld", a / 100, a % 100);
    }
    return sign + buf;
}

struct P { long long a, b, c; };
struct Q { long long l, r; };

void print(const vector<P> &ps, const vector<Q> &qs, int style = 0) {
    string out = to_string(ps.size()) + " " + to_string(qs.size()) + "\n";
    for (auto &p : ps) out += fmt(p.a, style) + " " + fmt(p.b, style) + " " + fmt(p.c, style) + "\n";
    for (auto &q : qs) out += fmt(q.l, style) + " " + fmt(q.r, style) + "\n";
    fputs(out.c_str(), stdout);
}

Q rq(long long lo, long long hi) {
    long long x = rnd(lo, hi), y = rnd(lo, hi);
    if (x > y) swap(x, y);
    return {x, y};
}

bool edge(int c) {
    vector<P> ps;
    vector<Q> qs;
    int style = 0;
    switch (c) {
        case 1: ps = {{-100, 300, 0}, {-100, 0, 600}}; qs = {{-100, 40}, {100, 200}, {250, 300}}; break;
        case 2: ps = {{-250, 125, -75}}; qs = {{37, 37}, {-100000, -100000}, {0, 0}}; break;
        case 3: ps = {{-1, 100000, 100000}, {-1000, -2000, 0}}; qs = {{-100000, -100000}, {100000, 100000}}; break;
        case 4: ps = {{-100, 300, 0}, {-100, 0, 600}, {-1000, 100000, -100000}, {-1, -40, 17}}; qs = {{-100000, 100000}}; break;
        // vertex = -b / (2a): a = -1 (100), b = 2 * x -> vertex x; x = 1.5 and x = -2.25
        case 5: ps = {{-100, 300, 0}, {-100, -450, 1000}}; qs = {{150, 300}, {-500, -225}, {-225, 150}}; break;
        case 6: ps = {{-1, 100000, 0}, {-1, -100000, 0}}; qs = {{-100000, 100000}, {-50, 50}, {99999, 100000}}; break;
        case 7: ps = {{-1000, 100000, 100000}, {-1000, -100000, -100000}};
            qs = {{-100000, -100000}, {100000, 100000}, {-100000, 100000}}; break;
        case 8: ps = {{-50, 100, 0}, {-100, 0, -50}, {-1000, 0, 1000}}; qs = {{-50, 50}, {-110, -100}, {0, 0}};
            style = 1; break;
        default: return false;
    }
    print(ps, qs, style);
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<P> ps;
    vector<Q> qs;
    if (mode == "max") {
        int n = 2000, q = 500000;
        for (int i = 0; i < n; ++i) {
            if (seed % 2 == 0) ps.push_back({rnd(-1000, -1), rnd(-100000, 100000), rnd(-100000, 100000)});
            else {
                long long x = rnd(-100000, 100000);  // vertex * 100; b = -2 a x with a = -0.01
                ps.push_back({-1, 2 * x / 100, rnd(-100000, 100000)});
            }
        }
        for (int i = 0; i < q; ++i) qs.push_back(rq(-100000, 100000));
        print(ps, qs);
        return 0;
    }
    int n = rnd(1, 5), q = rnd(1, 8), kind = seed % 3;
    for (int i = 0; i < n; ++i) {
        if (kind == 0) ps.push_back({rnd(-300, -1), rnd(-2000, 2000), rnd(-2000, 2000)});
        else if (kind == 1) ps.push_back({rnd(-1000, -1), rnd(-100000, 100000), rnd(-100000, 100000)});
        else ps.push_back({-100 * rnd(1, 10), 100 * rnd(-20, 20), 100 * rnd(-20, 20)});
    }
    for (int i = 0; i < q; ++i) {
        if (kind == 0) qs.push_back(rq(-1000, 1000));
        else if (kind == 1) qs.push_back(rq(-100000, 100000));
        else qs.push_back(rq(-10, 10)), qs.back().l *= 100, qs.back().r *= 100;
    }
    print(ps, qs, kind == 2 ? 1 : 0);
    return 0;
}
