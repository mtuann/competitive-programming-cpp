// Test generator for Codeforces 1402B: N segments without common points.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  N <= 8 on a grid of side 3..9; by seed % 4 also: all vertical, all parallel, horizontal and vertical only (the subtasks)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = 1e5, shape by seed % 4: 0 short random segments, one per grid cell; 1 all vertical, many with the same x; 2 long
//          almost horizontal segments (all active at once); 3 short segments between the long ones
// Edge cases:
//   1. the official sample
//   2. N = 2, the second segment far below the first (joined through the region below everything)
//   3. vertical segments on one line x = 0
//   4. equal x: segments that end and start on the same vertical line
//   5. a collinear chain on y = x
//   6. a segment that starts just after its neighbor ended (a region becomes larger between two starts)
//   7. corners of the box |x|, |y| = 1e7
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <utility>
#include <vector>
using namespace std;

using ll = long long;
using P = pair<ll, ll>;
mt19937_64 rng;
ll rnd(ll lo, ll hi) { return lo + (ll)(rng() % (unsigned long long)(hi - lo + 1)); }
struct S {
    P a, b;
};
ll cross(P a, P b, P c) { return (b.first - a.first) * (c.second - a.second) - (b.second - a.second) * (c.first - a.first); }
int sgn(ll v) { return (v > 0) - (v < 0); }
bool on(const S &s, P q) { return cross(s.a, s.b, q) == 0 && min(s.a, s.b) <= q && q <= max(s.a, s.b); }
bool touch(const S &s, const S &t) {
    if (on(s, t.a) || on(s, t.b) || on(t, s.a) || on(t, s.b)) return true;
    return sgn(cross(s.a, s.b, t.a)) * sgn(cross(s.a, s.b, t.b)) < 0 && sgn(cross(t.a, t.b, s.a)) * sgn(cross(t.a, t.b, s.b)) < 0;
}
void print(vector<S> v) {
    string out = to_string(v.size()) + '\n';
    for (auto &[a, b] : v)
        out += to_string(a.first) + ' ' + to_string(a.second) + ' ' + to_string(b.first) + ' ' + to_string(b.second) + '\n';
    cout << out;
}

bool edge(int c) {
    const ll B = 10000000;
    switch (c) {
        case 1: print({{{1, 3}, {3, 6}}, {{5, 1}, {5, 3}}, {{3, 3}, {6, 5}}, {{2, 1}, {4, 1}}, {{2, 3}, {4, 2}}}); return true;
        case 2: print({{{0, 50}, {3, 51}}, {{1, -50}, {2, -49}}}); return true;
        case 3: print({{{0, 5}, {0, 6}}, {{0, 1}, {0, 0}}, {{0, 2}, {0, 4}}, {{0, -3}, {0, -1}}}); return true;
        case 4: print({{{0, 0}, {2, 0}}, {{2, 1}, {4, 1}}, {{0, 3}, {2, 2}}, {{2, 3}, {2, 5}}, {{2, -1}, {5, -3}}, {{0, 9}, {2, 7}}}); return true;
        case 5: print({{{0, 0}, {1, 1}}, {{5, 5}, {4, 4}}, {{2, 2}, {3, 3}}, {{6, 6}, {9, 9}}}); return true;
        case 6: print({{{0, 0}, {10, 0}}, {{0, 9}, {10, 9}}, {{1, 4}, {3, 5}}, {{4, 7}, {6, 2}}, {{7, 5}, {8, 5}}}); return true;
        case 7: print({{{-B, -B}, {B, -B + 1}}, {{-B, B}, {B, B}}, {{-B, -B + 1}, {B, B - 1}}, {{B, 0}, {B, 1}}}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    ll seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<S> v;
    if (mode == "max") {
        const int N = 100000;
        int shape = seed % 4;
        if (shape == 0) {
            for (int i = 0; i < N; ++i) {  // cells of side 60000
                ll x = -9900000 + 60000ll * (i % 330), y = -9900000 + 60000ll * (i / 330);
                P a{x + rnd(0, 59999), y + rnd(0, 59999)}, b = a;
                while (b == a) b = {x + rnd(0, 59999), y + rnd(0, 59999)};
                v.push_back({a, b});
            }
        } else if (shape == 1) {
            for (int i = 0; i < N; ++i) v.push_back({{i % 300, 100 * (i / 300) + rnd(0, 40)}, {i % 300, 100 * (i / 300) + rnd(41, 99)}});
        } else {
            for (int i = 0; i < N; ++i) {
                ll y = 190ll * (i - N / 2);
                if (shape == 2 || i % 2) v.push_back({{-9900000 - rnd(0, 99999), y + rnd(0, 80)}, {9900000 + rnd(0, 99999), y + rnd(0, 80)}});
                else {
                    ll x = rnd(-9000000, 9000000);
                    v.push_back({{x, y + rnd(81, 189)}, {x + rnd(1, 1000), y + rnd(81, 189)}});
                }
            }
        }
    } else {
        ll r = rnd(3, 9);
        int n = rnd(2, 8), kind = seed % 4;
        P dir{rnd(0, 2), rnd(1, 2)};
        for (int t = 0; (int)v.size() < n && (t < 400 || v.size() < 2); ++t) {
            S s{{rnd(0, r), rnd(0, r)}, {rnd(0, r), rnd(0, r)}};
            if (kind == 1) s.b.first = s.a.first;
            if (kind == 2) {
                ll k = rnd(1, 2);
                s.b = {s.a.first + k * dir.first, s.a.second + k * dir.second};
            }
            if (kind == 3) (rnd(0, 1) ? s.b.first = s.a.first : s.b.second = s.a.second);
            bool ok = s.a != s.b;
            for (auto &o : v) ok = ok && !touch(s, o);
            if (ok) v.push_back(s);
        }
    }
    for (auto &s : v)
        if (rng() % 2) swap(s.a, s.b);
    shuffle(v.begin(), v.end(), rng);
    print(v);
    return 0;
}
