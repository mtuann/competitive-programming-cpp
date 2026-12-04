// Test generator for Oil (ICPC WF 2016 G): 1 <= n <= 2000 deposits "x0 x1 y", |x0|, |x1| <= 1e6, 1 <= y <= 1e6,
// no two deposits share a point (x0 > x1 and x0 = x1 are allowed).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, then n lines "x0 x1 y".
//   small  1 <= n <= 8 deposits, |x| <= 3..8, y in 1..5 (many equal heights and collinear endpoints), some given
//          right to left, some of width 0
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 2000; shape by seed % 4: 0 random over the full range; 1 2000 copies of [-1e6, 1e6] at y = 1..2000
//          (answer 4e9 > 2^31 - 1); 2 small grid |x| <= 60, y <= 40, several deposits per row (many equal
//          directions); 3 every deposit contains x = 0 (answer = total width), random widths. The checker knows
//          the answer of shapes 1 and 3 (all deposits share a common x).
// Edge cases:
//   1. sample 1 (answer 200)
//   2. sample 2 (answer 25; a deposit of width 0 and one given right to left)
//   3. n = 1, the widest deposit [-1e6, 1e6] (answer 2e6)
//   4. n = 1, width 0 (answer 0)
//   5. all deposits on one height (only one can be hit: the widest, answer 7)
//   6. three deposits that one line hits only through their endpoints: (0,1), (1,2), (2,3) (answer 15;
//      at the pivot (1, 2) one interval ends and another starts in the same direction)
//   7. the best line has negative slope and passes deposits above and below its pivot (answer 8)
//   8. coordinates at the limits: y = 1 and y = 1e6, x = +-1e6 (answer 2000002, a diagonal line)
//   9. a vertical stack of equal deposits, given right to left (answer 5 * 4 = 20)
//  10. a near miss: the endpoints are one unit off a common line (answer 10, not 15)
//  11. deposits on both sides of the pivot whose directions are exactly opposite (answer 12)
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;
typedef long long ll;
struct D { ll x0, x1, y; };

mt19937_64 rng;
ll rnd(ll lo, ll hi) { return lo + (ll)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<D> &d) {
    string out = to_string(d.size()) + "\n";
    for (auto &q : d) out += to_string(q.x0) + ' ' + to_string(q.x1) + ' ' + to_string(q.y) + '\n';
    fputs(out.c_str(), stdout);
}

bool clash(const D &a, const D &b) {
    if (a.y != b.y) return false;
    return max(min(a.x0, a.x1), min(b.x0, b.x1)) <= min(max(a.x0, a.x1), max(b.x0, b.x1));
}

int main(int argc, char **argv) {
    ll seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed((unsigned long long)seed * 1000003ULL + 17);
    vector<D> d;
    if (mode == "edge") {
        switch (seed) {
            case 1: d = {{100, 180, 20}, {30, 60, 30}, {70, 110, 40}, {10, 40, 50}, {0, 80, 70}}; break;
            case 2: d = {{50, 60, 10}, {-42, -42, 20}, {25, 0, 10}}; break;
            case 3: d = {{-1000000, 1000000, 1}}; break;
            case 4: d = {{5, 5, 7}}; break;
            case 5: d = {{0, 3, 4}, {5, 12, 4}, {-9, -4, 4}}; break;
            case 6: d = {{-5, 0, 1}, {1, 6, 2}, {-3, 2, 3}}; break;
            case 7: d = {{8, 10, 1}, {5, 7, 2}, {2, 4, 3}, {-1, 1, 4}, {20, 21, 3}}; break;
            case 8: d = {{-1000000, -999999, 1}, {999999, 1000000, 1000000}, {-1000000, 1000000, 500000}, {0, 1, 1}}; break;
            case 9: d = {{4, 0, 1}, {4, 0, 2}, {4, 0, 3}, {4, 0, 4}, {4, 0, 5}}; break;
            case 10: d = {{-5, 0, 1}, {2, 7, 2}, {-3, 2, 3}}; break;
            case 11: d = {{0, 4, 1}, {2, 6, 3}, {-2, 2, 5}}; break;
            default: return 3;
        }
        print(d);
        return 0;
    }
    if (mode == "max") {
        int n = 2000, shape = (int)(seed % 4);
        if (shape == 0) {
            while ((int)d.size() < n) {
                D q{rnd(-1000000, 1000000), rnd(-1000000, 1000000), rnd(1, 1000000)};
                bool ok = true;
                for (auto &e : d) if (clash(e, q)) { ok = false; break; }
                if (ok) d.push_back(q);
            }
        } else if (shape == 1) {
            for (int i = 1; i <= n; ++i) d.push_back({i % 2 ? -1000000 : 1000000, i % 2 ? 1000000 : -1000000, i});
        } else if (shape == 2) {
            for (int y = 1; (int)d.size() < n; ++y)
                for (ll x = -60 + rnd(0, 2); x <= 58 && (int)d.size() < n; ) {
                    ll w = rnd(0, 4);
                    if (x + w > 60) break;
                    d.push_back({x, x + w, y});
                    x += w + 1 + rnd(0, 3);
                }
        } else {
            vector<ll> ys;
            for (int i = 1; i <= n; ++i) ys.push_back(i * 500);
            for (int i = 0; i < n; ++i) d.push_back({-rnd(0, 1000000), rnd(0, 1000000), ys[i]});
        }
        shuffle(d.begin(), d.end(), rng);
        print(d);
        return 0;
    }
    int n = (int)rnd(1, 8);
    ll R = rnd(3, 8);
    int tries = 0;
    while ((int)d.size() < n && tries < 1000) {
        ++tries;
        ll a = rnd(-R, R), b = rng() % 5 == 0 ? a : rnd(-R, R);
        D q{a, b, rnd(1, 5)};
        bool ok = true;
        for (auto &e : d) if (clash(e, q)) { ok = false; break; }
        if (ok) d.push_back(q);
    }
    print(d);
    return 0;
}
