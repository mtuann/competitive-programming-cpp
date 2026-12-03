// Test generator for CSES 3410 Maximum Manhattan Distances: 1 <= n <= 2e5, |x|, |y| <= 1e9, points distinct.
// Prints n, then n lines "x y".
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n <= 10, coordinates in [-r, r] with r <= 6 (ties between u and v); readable
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 2e5; shape by seed % 4: 0 uniform in the full box; 1 points on the diamond |x| + |y| = 1e9 (u or v
//          range fixed by pairs, many ties); 2 a cloud near the origin, then the four corners at the very end;
//          3 the line y = x (only u varies, v = 0)
// Edge cases:
//   1. n = 1: the answer is 0
//   2. the official sample
//   3. two opposite corners (-1e9, -1e9), (1e9, 1e9): distance 4e9 overflows int
//   4. (0, 0) then (1e9, -1e9): the farthest pair needs v = x - y (u stays 0)
//   5. the largest |dx| and the largest |dy| come from different pairs: adding them gives a wrong answer
//   6. all points on the anti-diagonal x + y = 0, sorted outwards (u range stays 0)
//   7. all coordinates negative, the first point is the far corner (-1e9, -1e9): the answer only grows
//   8. a horizontal line, points in decreasing x (the minimum changes every time)
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <set>
#include <string>
#include <utility>
#include <vector>
using namespace std;

using P = pair<long long, long long>;
mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }
const long long L = 1000000000;

void print(const vector<P>& v) {
    string out = to_string(v.size()) + '\n';
    for (auto& [x, y] : v) out += to_string(x) + ' ' + to_string(y) + '\n';
    cout << out;
}

// fill up to n distinct points with f(), keeping the order in which they were produced
template <class F> vector<P> distinct(int n, F f, int tries = 50000000) {
    set<P> seen;
    vector<P> v;
    while ((int)v.size() < n && tries-- > 0) {
        P p = f();
        if (seen.insert(p).second) v.push_back(p);
    }
    return v;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") {
        vector<P> v;
        switch (seed) {
            case 1: v = {{rnd(-L, L), rnd(-L, L)}}; break;
            case 2: v = {{1, 1}, {3, 2}, {2, 4}, {2, 1}, {4, 5}}; break;
            case 3: v = {{-L, -L}, {L, L}}; break;
            case 4: v = {{0, 0}, {L, -L}}; break;
            case 5: v = {{0, 0}, {10, 1}, {1, 10}}; break;   // max |dx| 10, max |dy| 10, but the answer is 11 then 18
            case 6: for (int i = 0; i <= 20; ++i) v.push_back({i % 2 ? i : -i, i % 2 ? -i : i}); break;
            case 7: v = {{-L, -L}}; for (int i = 1; i <= 15; ++i) v.push_back({-L + i * i, -i * 1000}); break;
            case 8: for (int i = 0; i < 15; ++i) v.push_back({L - i * 7, 5}); break;
            default: return 3;
        }
        print(v);
        return 0;
    }
    if (mode == "max") {
        int n = 200000;
        vector<P> v;
        switch (seed % 4) {
            case 0: v = distinct(n, [] { return P{rnd(-L, L), rnd(-L, L)}; }); break;
            case 1: v = distinct(n, [] { long long x = rnd(-L, L), r = L - llabs(x); return P{x, rnd(0, 1) ? r : -r}; }); break;
            case 2:
                v = distinct(n - 4, [] { return P{rnd(-1000, 1000), rnd(-1000, 1000)}; });
                for (P c : {P{L, L}, P{-L, -L}, P{L, -L}, P{-L, L}}) v.push_back(c);
                break;
            default: v = distinct(n, [] { long long t = rnd(-L, L); return P{t, t}; }); break;
        }
        print(v);
        return 0;
    }
    int n = rnd(1, 10);
    long long r = rnd(1, 6);
    print(distinct(n, [&] { return P{rnd(-r, r), rnd(-r, r)}; }));
    return 0;
}
