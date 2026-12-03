// Test generator for CSES 1740 Intersection Points (1 <= n <= 1e5 horizontal or vertical segments,
// |coordinates| <= 1e6, x1 <= x2, y1 <= y2, not a single point; no parallel segments intersect and no
// endpoint is an intersection point).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, then n lines "x1 y1 x2 y2".
//   small  1 <= n <= 8 segments in a box of radius 3..6, retried until the input satisfies the guarantees
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1e5 (shape 0: about 97 000 after removing repeated coordinates); shape by seed % 4: 0 random (horizontals on even y with even x ends, verticals on odd x
//          with odd y ends, so no endpoint is ever a crossing); 1 50 000 long horizontals x 50 000 long
//          verticals, every pair crosses (answer 2.5e9 > 2^31 - 1); 2 only 3 distinct y values, each cut into
//          many disjoint horizontals, plus verticals (many equal y in the active set); 3 only 3 distinct x
//          values for all verticals and horizontal ends (many events with equal x)
// Edge cases:
//   1. the CSES sample (answer 2)
//   2. n = 1, one horizontal (answer 0)
//   3. n = 1, one vertical (answer 0)
//   4. only horizontals, several disjoint ones on the same y (answer 0)
//   5. verticals one unit inside each end of a horizontal (answer 2)
//   6. coordinates at +-1e6 (answer 2)
//   7. a 3 x 3 grid of crossings (answer 9)
//   8. a near miss: a vertical ending one unit below a horizontal (answer 0)
//   9. verticals at the x of a horizontal's end but above or below it (equal-x events, answer 0)
//  10. horizontals at y = -1e6 and y = 1e6 (the lowest and highest Fenwick index), one crossing (answer 1)
//  11. a vertical to the right of a horizontal's end, across its y (the horizontal must be removed, answer 0)
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;
typedef long long ll;
struct S { ll x1, y1, x2, y2; };

mt19937_64 rng;
ll rnd(ll lo, ll hi) { return lo + (ll)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<S> &s) {
    string out = to_string(s.size()) + "\n";
    for (auto &q : s) out += to_string(q.x1) + ' ' + to_string(q.y1) + ' ' + to_string(q.x2) + ' ' + to_string(q.y2) + '\n';
    fputs(out.c_str(), stdout);
}

bool hor(const S &s) { return s.y1 == s.y2; }
bool on(const S &s, ll x, ll y) { return s.x1 <= x && x <= s.x2 && s.y1 <= y && y <= s.y2; }

// the CSES guarantees, checked by brute force (small inputs only)
bool valid(const vector<S> &s) {
    for (size_t i = 0; i < s.size(); ++i)
        for (size_t j = i + 1; j < s.size(); ++j) {
            const S &a = s[i], &b = s[j];
            if (hor(a) == hor(b)) {  // parallel: must not share a point
                if (hor(a) && a.y1 == b.y1 && max(a.x1, b.x1) <= min(a.x2, b.x2)) return false;
                if (!hor(a) && a.x1 == b.x1 && max(a.y1, b.y1) <= min(a.y2, b.y2)) return false;
            } else {
                const S &h = hor(a) ? a : b, &v = hor(a) ? b : a;
                ll x = v.x1, y = h.y1;
                if (on(h, x, y) && on(v, x, y)) {
                    if ((x == h.x1 || x == h.x2) || (y == v.y1 || y == v.y2)) return false;  // endpoint is a crossing
                }
            }
        }
    return true;
}

bool edge(int c) {
    const ll B = 1000000;
    switch (c) {
        case 1: print({{2, 3, 7, 3}, {3, 1, 3, 5}, {6, 2, 6, 6}}); return true;
        case 2: print({{-5, 2, 5, 2}}); return true;
        case 3: print({{4, -1, 4, 9}}); return true;
        case 4: print({{0, 1, 2, 1}, {3, 1, 5, 1}, {7, 1, 9, 1}, {0, 2, 9, 2}}); return true;
        case 5: print({{0, 0, 10, 0}, {1, -2, 1, 2}, {9, -2, 9, 2}}); return true;
        case 6: print({{-B, 0, B, 0}, {-B + 1, -B, -B + 1, B}, {B - 1, -B, B - 1, B}}); return true;
        case 7: print({{0, 1, 6, 1}, {0, 3, 6, 3}, {0, 5, 6, 5}, {1, 0, 1, 6}, {3, 0, 3, 6}, {5, 0, 5, 6}}); return true;
        case 8: print({{0, 5, 9, 5}, {4, 0, 4, 4}}); return true;
        case 9: print({{0, 0, 4, 0}, {4, 1, 4, 3}, {0, -3, 0, -1}, {4, -6, 4, -2}}); return true;
        case 10: print({{-B, -B, B, -B}, {-B, B, B, B}, {-5, 0, 5, 0}, {1, -B + 1, 1, B - 1}}); return true;
        case 11: print({{0, 0, 4, 0}, {6, -1, 6, 1}}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    ll seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<S> s;
    if (mode == "max") {
        const int N = 100000;
        const ll B = 1000000;
        int shape = seed % 4;
        if (shape == 1) {
            for (int i = 0; i < N / 2; ++i) s.push_back({-B, 2 * i - 50000, B, 2 * i - 50000});
            for (int i = 0; i < N / 2; ++i) s.push_back({2 * i - 49999, -B + 1, 2 * i - 49999, B - 1});
        } else if (shape == 2) {
            // horizontals on y = -2, 0, 2 cut into pieces [x, x + 6] with even ends, verticals on odd x
            for (int i = 0; (int)s.size() < N / 2; ++i) {
                ll y = 2 * (i % 3) - 2, x = -B + 8 * (i / 3);
                s.push_back({x, y, x + 6, y});
            }
            vector<ll> xs;  // distinct odd x for the verticals
            for (int i = 0; i < N / 2; ++i) xs.push_back(2 * rnd(-B / 2, B / 2 - 1) + 1);
            sort(xs.begin(), xs.end()), xs.erase(unique(xs.begin(), xs.end()), xs.end());
            for (ll x : xs) {
                ll y1 = 2 * rnd(-10, 0) - 1;
                s.push_back({x, y1, x, y1 + 2 * rnd(1, 10)});
            }
            for (ll x = -B + 1; (int)s.size() < N; x += 2)  // fill up with short verticals far left, below y = -2
                if (!binary_search(xs.begin(), xs.end(), x)) s.push_back({x, -9, x, -7});
        } else if (shape == 3) {
            // verticals on x = -1, 1, 3 stacked in disjoint odd-ended pieces; horizontals ending at x in {-2, 0, 2, 4}
            for (int i = 0; (int)s.size() < N / 2; ++i) {
                ll x = 2 * (i % 3) - 1, y = -B + 1 + 4 * (i / 3);
                s.push_back({x, y, x, y + 2});
            }
            for (int i = 0; (int)s.size() < N; ++i) {
                ll y = -B + 2 * i, a = 2 * rnd(-1, 2), b = 2 * rnd(-1, 2);
                if (a == b) b = a + 2;
                if (a > b) swap(a, b);
                s.push_back({a, y, b, y});
            }
        } else {
            // random: distinct even y for horizontals, distinct odd x for verticals
            vector<ll> ys, xs;
            for (int i = 0; i < N / 2; ++i) ys.push_back(2 * rnd(-B / 2, B / 2)), xs.push_back(2 * rnd(-B / 2, B / 2 - 1) + 1);
            sort(ys.begin(), ys.end()), ys.erase(unique(ys.begin(), ys.end()), ys.end());
            sort(xs.begin(), xs.end()), xs.erase(unique(xs.begin(), xs.end()), xs.end());
            for (ll y : ys) {
                ll a = 2 * rnd(-B / 2, B / 2), b = 2 * rnd(-B / 2, B / 2);
                if (a == b) b = a == B ? a - 2 : a + 2;
                s.push_back({min(a, b), y, max(a, b), y});
            }
            for (ll x : xs) {
                ll a = 2 * rnd(-B / 2, B / 2 - 1) + 1, b = 2 * rnd(-B / 2, B / 2 - 1) + 1;
                if (a == b) b = a > 0 ? a - 2 : a + 2;
                s.push_back({x, min(a, b), x, max(a, b)});
            }
        }
        shuffle(s.begin(), s.end(), rng);
    } else {
        do {
            s.clear();
            int n = rnd(1, 8);
            ll r = rnd(3, 6);
            for (int i = 0; i < n; ++i) {
                ll a = rnd(-r, r), b = rnd(-r, r), c = rnd(-r, r);
                if (b == c) c = b + 1;
                if (b > c) swap(b, c);
                if (rnd(0, 1)) s.push_back({b, a, c, a});
                else s.push_back({a, b, a, c});
            }
        } while (!valid(s));
    }
    print(s);
    return 0;
}
