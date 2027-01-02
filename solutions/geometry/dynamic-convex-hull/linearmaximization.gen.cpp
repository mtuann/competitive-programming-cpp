// Test generator for ABC244 Ex: 1 <= Q <= 2e5, |X|, |Y|, |A|, |B| <= 1e9, points distinct. Prints Q, then "X Y A B".
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  Q <= 15, points in [-r, r]^2 with r <= 4, |A|, |B| <= 4 (zero, parallel and edge-normal directions); readable
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    Q = 2e5; shape by seed % 4: 0 uniform; 1 corners (x, -x^2) in random order; 2 a full circle of corners;
//          3 points with |x|, |y| in {1e9 - 1000 .. 1e9} and directions of size 1e9
// Edge cases:
//   1. the first official sample
//   2. the second official sample (the direction (0, 0) appears)
//   3. one point only
//   4. vertical set: all points have the same x; horizontal and vertical directions
//   5. horizontal set with B = 0 and both signs of A
//   6. a direction orthogonal to an edge: two corners are equally good
//   7. the corners of the box +-1e9 with directions +-1e9 (the largest sums)
//   8. a point that erases all inner corners; the links between neighbors must be repaired
#include <algorithm>
#include <cmath>
#include <cstdlib>
#include <iostream>
#include <random>
#include <set>
#include <string>
#include <utility>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

struct Q {
    long long x, y, a, b;
};

void print(const vector<Q>& v) {
    string out = to_string(v.size()) + '\n';
    for (auto& q : v) out += to_string(q.x) + ' ' + to_string(q.y) + ' ' + to_string(q.a) + ' ' + to_string(q.b) + '\n';
    cout << out;
}

bool edge(int c) {
    const long long L = 1000000000;
    switch (c) {
        case 1: print({{1, 0, -1, -1}, {0, 1, 2, 0}, {-1, 0, 1, 1}, {0, -1, 1, -2}}); return true;
        case 2: print({{-1, 4, -8, -2}, {9, -9, -7, 7}, {4, 1, 6, 7}, {-4, -1, -4, -5}, {-9, 3, -2, -6}, {-1, 0, -8, 5}, {-8, -5, 0, 0}, {8, 3, 0, -4}, {2, -5, 2, 5}}); return true;
        case 3: print({{-7, 3, 2, -5}}); return true;
        case 4: print({{2, 0, 1, 0}, {2, 5, 0, 1}, {2, -5, 0, -1}, {2, 3, -1, 0}, {2, 9, 3, -2}}); return true;
        case 5: print({{0, 1, 1, 0}, {5, 1, 1, 0}, {-5, 1, -1, 0}, {3, 1, -1, 0}, {1, 1, 0, 1}, {2, 1, 0, -1}}); return true;
        case 6: print({{0, 0, 1, 1}, {4, 0, 0, 1}, {0, 4, 1, 1}, {1, 3, 1, 1}, {4, 4, 1, 0}, {2, 2, 0, 1}}); return true;
        case 7: print({{-L, -L, L, L}, {L, L, -L, -L}, {L, -L, -L, L}, {-L, L, L, -L}, {0, 0, L, L}, {L, 0, L, 0}}); return true;
        case 8: print({{-3, 0, 1, 1}, {3, 0, 1, 1}, {-2, 3, 0, 1}, {-1, 4, 1, 3}, {0, 5, -1, 3}, {1, 4, 1, 1}, {2, 3, 2, 1}, {0, 99, 1, 1}, {1, 5, 99, 3}, {1, 70, -1, 3}}); return true;
    }
    return false;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<Q> v;
    if (mode == "max") {
        const int N = 200000;
        const long long L = 1000000000;
        int shape = seed % 4;
        set<pair<long long, long long>> used;
        vector<long long> xs;
        for (long long x = -31000; x <= 31000; ++x) xs.push_back(x);
        shuffle(xs.begin(), xs.end(), rng);
        while ((int)v.size() < N) {
            size_t i = used.size();
            long long x = rnd(-L, L), y = rnd(-L, L), a = rnd(-L, L), b = rnd(-L, L);
            if (shape == 1 && i < xs.size()) x = xs[i], y = -x * x, a = rnd(-62000, 62000), b = 1;
            else if (shape == 1) y = rnd(-L, -L + 30000000), x = rnd(-31000, 31000), a = rnd(-62000, 62000), b = 1;
            if (shape == 2) {
                double t = (double)rnd(0, 1000000000) * 6.283185307179586e-9;
                x = llround(cos(t) * 999999999), y = llround(sin(t) * 999999999);
            }
            if (shape == 3) x = rnd(L - 1000, L) * (rng() % 2 ? 1 : -1), y = rnd(L - 1000, L) * (rng() % 2 ? 1 : -1);
            if (used.insert({x, y}).second) v.push_back({x, y, a, b});
        }
        print(v);
        return 0;
    }
    int q = rnd(1, 15), r = rnd(1, 4);
    q = min(q, (2 * r + 1) * (2 * r + 1));
    set<pair<long long, long long>> used;
    while ((int)v.size() < q) {
        long long x = rnd(-r, r), y = rnd(-r, r);
        if (used.insert({x, y}).second) v.push_back({x, y, rnd(-4, 4), rnd(-4, 4)});
    }
    print(v);
    return 0;
}
