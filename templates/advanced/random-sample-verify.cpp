// Template: random sampling with exact verification (a Monte Carlo search with one-sided error)
// Signal: a witness exists only if some small part of it (two points, one element, one pivot) is "inside" a large
//         good set; a random draw hits it with probability q, and one candidate can be checked exactly in O(n).
// Assumes: 0-based vector of DISTINCT points, |x|, |y| <= 1e9 (each cross product fits in long long);
//          need >= 1; the generator is seeded once from the clock, outside the trial loop.
// Exposes:
//   cross(o, a, b)                    (a - o) x (b - o); 0 exactly when o, a, b are collinear
//   line_has(pts, a, b, need)         exact check: does the line through a != b hold >= need points? stops early
//   heavy_line(pts, need, rng, T)     T random pairs, each verified; true = a line was verified (always right),
//                                     false = all T trials missed (wrong with probability <= (1 - q)^T)
//   hit_probability(n, k)             q = k(k-1) / (n(n-1)): both points of a random pair lie on a k-point line
//   trials_for(q, eps)                the smallest T >= 1 with (1 - q)^T <= eps
// Complexity: O(T n) time worst case (each verification stops after n - need + 1 misses), O(1) extra memory.
// Main trap: drawing j uniformly from all n indices: j = i gives the "line" through one point twice, every
//            cross product is 0, and the check says yes on every input. Draw j != i.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/advanced/randomized-algorithms/

#include <algorithm>
#include <chrono>
#include <cmath>
#include <cstdio>
#include <random>
#include <vector>

using namespace std;

using ll = long long;
struct Pt {
    ll x, y;
};

ll cross(Pt o, Pt a, Pt b) { return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x); }

bool line_has(const vector<Pt> &pts, Pt a, Pt b, int need) {
    int n = (int)pts.size(), on = 0, off = 0;
    for (const Pt &c : pts) {
        if (cross(a, b, c) == 0) {
            if (++on >= need) return true;
        } else if (++off > n - need) {
            return false;                       // too many points off the line: it cannot reach need
        }
    }
    return false;
}

bool heavy_line(const vector<Pt> &pts, int need, mt19937_64 &rng, int trials) {
    int n = (int)pts.size();
    if (need <= 2) return n >= need;            // one or two points always lie on a line
    for (int t = 0; t < trials; ++t) {
        int i = (int)(rng() % n), j = (int)(rng() % (n - 1));
        if (j >= i) ++j;                        // a uniform pair i != j
        if (line_has(pts, pts[i], pts[j], need)) return true;
    }
    return false;
}

double hit_probability(ll n, ll k) { return (double)(k * (k - 1)) / (double)(n * (n - 1)); }

int trials_for(double q, double eps) {
    if (q >= 1) return 1;                       // log1p(-1) = -inf would give 0 trials
    return max(1, (int)ceil(log(eps) / log1p(-q)));
}

int main() {
    mt19937_64 rng(chrono::steady_clock::now().time_since_epoch().count());
    // 100000 points: 20000 on the line y = 2x + 7 (exactly 20 percent), 80000 scattered strictly above it.
    vector<Pt> pts;
    for (ll k = 0; k < 20000; ++k) pts.push_back({k, 2 * k + 7});
    for (ll k = 1; k <= 80000; ++k) pts.push_back({20000 + k, 2 * (20000 + k) + 8 + k * 7919 % 1000003});
    int n = (int)pts.size(), need = (n * 20 + 99) / 100;
    double q = hit_probability(n, need);
    int T = trials_for(q, 1e-9);
    printf("n = %d, need = %d, q = %.5f, trials for error 1e-9: %d\n", n, need, q, T);
    printf("heavy line found: %s\n", heavy_line(pts, need, rng, T) ? "yes" : "no");
    return 0;
}
