// Test generator for Codeforces 70D: 4 <= q <= 1e5, |x|, |y| <= 1e6, added points distinct, the first three queries
// add a real triangle, at least one query of type 2. Prints q, then q lines "t x y".
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  q <= 24 on a grid [-r, r]^2 with r <= 5: many collinear points, equal x and border queries; readable
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    q = 1e5; shape by seed % 5: 0 uniform; 1 corners (x, x^2) in random order, with queries next to the
//          curve; 2 the same corners from left to right, then a few points that erase thousands at once;
//          3 a dense grid (few corners); 4 a growing diamond: every added point is outside and erases old corners
// Edge cases:
//   1. the official sample
//   2. the first triangle has a vertical left side; queries on that side, above it and below it
//   3. a vertical right side that grows up and down; queries at its x
//   4. collinear points on one edge, added from the middle outwards; queries on and just off the edge
//   5. a new highest point at an x that already has a corner (the old corner must be replaced)
//   6. one point that erases every corner of the upper chain except the two ends
//   7. a point left of all others and a point right of all others that erase from one side only
//   8. the corners of the box +-1e6 (largest cross products) and queries one unit inside / on the border
//   9. a point that is inside: nothing changes, then the same queries again
//  10. a new point that makes an old corner collinear; the old corner must still be inside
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

struct Q {
    int t;
    long long x, y;
};

void print(const vector<Q>& v) {
    string out = to_string(v.size()) + '\n';
    for (auto& q : v) out += to_string(q.t) + ' ' + to_string(q.x) + ' ' + to_string(q.y) + '\n';
    cout << out;
}

bool edge(int c) {
    const long long L = 1000000;
    switch (c) {
        case 1: print({{1, 0, 0}, {1, 2, 0}, {1, 2, 2}, {2, 1, 0}, {1, 0, 2}, {2, 1, 1}, {2, 2, 1}, {2, 20, -1}}); return true;
        case 2: print({{1, 0, 0}, {1, 0, 4}, {1, 3, 1}, {2, 0, 2}, {2, 0, 0}, {2, 0, 4}, {2, 0, 5}, {2, 0, -1}, {2, -1, 2}}); return true;
        case 3: print({{1, 0, 0}, {1, 4, 0}, {1, 4, 1}, {2, 4, 2}, {1, 4, 3}, {2, 4, 2}, {1, 4, -2}, {2, 4, -1}, {2, 4, -3}, {2, 4, 3}, {2, 5, 0}}); return true;
        case 4: print({{1, 4, 2}, {1, 6, 3}, {1, 5, 0}, {1, 2, 1}, {1, 8, 4}, {1, 0, 0}, {2, 2, 1}, {2, 4, 2}, {2, 3, 2}, {2, 8, 4}, {2, 10, 5}, {2, 4, 1}}); return true;
        case 5: print({{1, 0, 0}, {1, 6, 0}, {1, 3, 2}, {2, 3, 4}, {1, 3, 5}, {2, 3, 4}, {1, 3, -3}, {2, 3, -2}, {2, 3, 6}}); return true;
        case 6: print({{1, -3, 0}, {1, 3, 0}, {1, 0, 9}, {1, -2, 5}, {1, 2, 5}, {1, -1, 8}, {1, 1, 8}, {2, 2, 6}, {1, 0, 100}, {2, 2, 6}, {2, -2, 33}, {2, -2, 34}}); return true;
        case 7: print({{1, 0, 0}, {1, 4, 0}, {1, 1, 3}, {1, 3, 3}, {1, 2, 4}, {1, -9, 3}, {2, -4, 3}, {2, 0, 4}, {1, 14, 5}, {2, 3, 4}, {2, 9, 5}, {2, 14, 5}}); return true;
        case 8: print({{1, -L, -L}, {1, L, L}, {1, L, -L}, {2, -L, L}, {2, 0, 0}, {2, -1, 0}, {2, 0, 1}, {1, -L, L}, {2, -L, L}, {2, -L, 0}, {2, L, 999999}, {2, 0, L}}); return true;
        case 9: print({{1, 0, 0}, {1, 9, 0}, {1, 0, 9}, {2, 4, 5}, {2, 5, 5}, {1, 2, 2}, {1, 4, 5}, {2, 4, 5}, {2, 5, 5}, {2, 2, 2}}); return true;
        case 10: print({{1, 0, 0}, {1, 2, 2}, {1, 3, 0}, {1, 4, 4}, {2, 2, 2}, {2, 3, 3}, {2, 1, 2}, {1, 6, 6}, {2, 4, 4}, {2, 5, 5}, {2, 6, 6}, {2, 7, 7}}); return true;
    }
    return false;
}

bool flat(P a, P b, P c) {
    return (b.first - a.first) * (c.second - a.second) == (b.second - a.second) * (c.first - a.first);
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<Q> v;
    set<P> used;
    auto add = [&](long long x, long long y) {
        if (used.insert({x, y}).second) v.push_back({1, x, y});
    };
    if (mode == "max") {
        const int N = 100000;
        const long long L = 1000000;
        int shape = seed % 5;
        if (shape == 0) {
            while ((int)v.size() < N)
                if (v.size() < 3 || rng() % 2) add(rnd(-L, L), rnd(-L, L));
                else v.push_back({2, rnd(-L, L), rnd(-L, L)});
        } else if (shape == 1 || shape == 2) {
            vector<long long> xs;
            for (long long x = -999; x <= 999; ++x) xs.push_back(x);
            if (shape == 1) shuffle(xs.begin(), xs.end(), rng);
            for (long long x : xs) add(x, x * x);
            for (int k = 1; (int)v.size() < N; ++k) {
                long long x = rnd(-1000, 1000);
                if (shape == 2 && k % 20000 == 0) add(x, -L + k / 20000);
                else v.push_back({2, x, x * x + rnd(-1, 1) * (k % 2)});
            }
        } else if (shape == 3) {
            while ((int)v.size() < N)
                if (v.size() < 3 || rng() % 3) add(rnd(-300, 300), rnd(-300, 300));
                else v.push_back({2, rnd(-301, 301), rnd(-301, 301)});
        } else {
            for (long long k = 1; (int)v.size() < N; ++k) {
                long long a = rnd(0, k), b = k * 19 - a, sx = k % 2 ? 1 : -1, sy = k / 2 % 2 ? 1 : -1;
                add(sx * a, sy * b);
                if (v.size() > 3) v.push_back({2, sx * rnd(0, 2 * a), sy * rnd(0, b)});
            }
        }
        while (flat({v[0].x, v[0].y}, {v[1].x, v[1].y}, {v[2].x, v[2].y})) {
            int i = rng() % v.size();
            if (v[i].t == 1) swap(v[2], v[i]);
        }
        if ((int)v.size() > N) v.resize(N);
        print(v);
        return 0;
    }
    long long r = rnd(2, 5);
    P a, b, c;
    do a = {rnd(-r, r), rnd(-r, r)}, b = {rnd(-r, r), rnd(-r, r)}, c = {rnd(-r, r), rnd(-r, r)};
    while (flat(a, b, c));
    add(a.first, a.second), add(b.first, b.second), add(c.first, c.second);
    int q = rnd(4, 24);
    while ((int)v.size() < q - 1)
        if (rng() % 2) add(rnd(-r, r), rnd(-r, r));
        else v.push_back({2, rnd(-r - 1, r + 1), rnd(-r - 1, r + 1)});
    v.push_back({2, rnd(-r, r), rnd(-r, r)});
    print(v);
    return 0;
}
