// Test generator for CSES 1741 Area of Rectangles (1 <= n <= 1e5, -1e6 <= x1 < x2 <= 1e6, -1e6 <= y1 < y2 <= 1e6).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, then n lines "x1 y1 x2 y2".
//   small  1 <= n <= 8 rectangles in a box of radius 4 or 1e6 (by seed % 2)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1e5; shape by seed % 3: 0 random; 1 nested squares around the origin (every y distinct, deep
//          cover counts); 2 thin horizontal and vertical strips crossing (a grid of overlaps)
// Edge cases:
//   1. the CSES sample (24)
//   2. n = 1
//   3. two identical rectangles (counted once)
//   4. two rectangles touching along an edge (areas add)
//   5. one rectangle inside another
//   6. the full square [-1e6, 1e6]^2 (4e12, beyond 32 bits)
//   7. a cross: a wide and a tall rectangle overlapping in the middle
//   8. rectangles that share only x-coordinates (events with equal x: open and close at once)
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;
typedef long long ll;
struct R { ll a, b, c, d; };

mt19937_64 rng;
ll rnd(ll lo, ll hi) { return lo + (ll)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<R> &r) {
    string out = to_string(r.size()) + "\n";
    for (auto &q : r) out += to_string(q.a) + ' ' + to_string(q.b) + ' ' + to_string(q.c) + ' ' + to_string(q.d) + '\n';
    fputs(out.c_str(), stdout);
}

R rect(ll lo, ll hi) {
    ll a = rnd(lo, hi - 1), b = rnd(lo, hi - 1);
    return {a, b, rnd(a + 1, hi), rnd(b + 1, hi)};
}

bool edge(int c) {
    const ll B = 1000000;
    switch (c) {
        case 1: print({{1, 3, 4, 5}, {3, 1, 7, 4}, {5, 3, 8, 6}}); return true;
        case 2: print({{-3, -2, 4, 5}}); return true;
        case 3: print({{0, 0, 5, 5}, {0, 0, 5, 5}}); return true;
        case 4: print({{0, 0, 2, 3}, {2, 0, 5, 3}, {0, 3, 5, 4}}); return true;
        case 5: print({{0, 0, 10, 10}, {2, 3, 4, 7}}); return true;
        case 6: print({{-B, -B, B, B}}); return true;
        case 7: print({{-5, -1, 5, 1}, {-1, -5, 1, 5}}); return true;
        case 8: print({{0, 0, 3, 1}, {3, 2, 6, 3}, {0, 4, 6, 5}, {3, 0, 6, 1}}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    ll seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<R> r;
    if (mode == "max") {
        const int N = 100000;
        const ll B = 1000000;
        int shape = seed % 3;
        for (int i = 0; i < N; ++i) {
            if (shape == 1) {
                ll h = B - 10LL * i;  // h from 1e6 down to 10
                r.push_back({-h, -h + (i % 7), h, h - (i % 5)});
            } else if (shape == 2) {
                ll t = rnd(-B, B - 2);
                if (i % 2) r.push_back({-B, t, B, t + 2});
                else r.push_back({t, -B, t + 2, B});
            } else {
                r.push_back(rect(-B, B));
            }
        }
    } else {
        int n = rnd(1, 8);
        ll lim = seed % 2 ? 4 : 1000000;
        for (int i = 0; i < n; ++i) r.push_back(rect(-lim, lim));
    }
    print(r);
    return 0;
}
