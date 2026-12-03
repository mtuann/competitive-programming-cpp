// Problem: Finding Lines
// Judge: Kattis (NWERC 2014)
// Source URL: https://open.kattis.com/problems/findinglines
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/advanced/randomized-algorithms/findinglines/
//
// Is there a line through at least need = ceil(n p / 100) of the n distinct points? If such a line exists,
// a random pair of points lies on it with probability q = need(need-1) / (n(n-1)), about (p/100)^2 >= 0.028.
// Try T random pairs, verify each line exactly with cross products in O(n), and stop at the first success.
// "possible" is always right (it was verified); "impossible" is wrong only if all T trials missed, with
// probability (1 - q)^T <= 1e-12. Time O(T n) with T <= 1000.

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

int main() {
    int n, p;
    if (scanf("%d %d", &n, &p) != 2) return 0;
    vector<Pt> pts(n);
    for (auto &q : pts) scanf("%lld %lld", &q.x, &q.y);
    int need = (n * p + 99) / 100;                       // ceil(n p / 100), exact in integers
    if (need <= 2) {                                     // one or two points always lie on a line
        puts("possible");
        return 0;
    }
    double q = (double)need * (need - 1) / ((double)n * (n - 1));
    int trials = q >= 1 ? 1 : max(1, (int)ceil(log(1e-12) / log1p(-q)));
    mt19937_64 rng(chrono::steady_clock::now().time_since_epoch().count());
    for (int t = 0; t < trials; ++t) {
        int i = (int)(rng() % n), j = (int)(rng() % (n - 1));
        if (j >= i) ++j;                                 // a uniform pair i != j
        int on = 0, off = 0;
        for (const Pt &c : pts) {
            if (cross(pts[i], pts[j], c) == 0) {
                if (++on >= need) {
                    puts("possible");
                    return 0;
                }
            } else if (++off > n - need) {
                break;                                   // this line can no longer reach need points
            }
        }
    }
    puts("impossible");
    return 0;
}
