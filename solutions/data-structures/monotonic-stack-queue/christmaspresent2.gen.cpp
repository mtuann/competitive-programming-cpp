// Test generator for AtCoder ABC334 F Christmas Present 2 (1 <= K <= N <= 2e5, |coordinates| <= 1e9, Santa's house
// differs from every child's house, children's houses pairwise different).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "N K", "S_X S_Y", then N lines "X_i Y_i".
//   small  N <= 10, coordinates in -4..4 (readable, many collinear points) or the full range
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = 2e5 (the brute force is not run); shape by seed % 4: 0 random K, 1 K = 1, 2 K = N,
//          3 K = 2 with the children in a far cluster (every window minimum moves)
// Edge cases:
//   1-3. the three official samples (answers 7 + sqrt(5), 4, 11347715738.1165924...)
//   4. N = 1, K = 1: there and back
//   5. K = 1: every child is its own trip, answer 2 * sum of the home distances
//   6. K = N, children far away in a row: one trip is best
//   7. K = N but the children alternate between two far sides of the house: going home in between is best
//   8. coordinates +-1e9 at the four corners (distances near 2.8e9, sums near 1e10: no int)
//   9. N = 16, K = 3, children on a circle around the house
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
using P = pair<long long, long long>;

void print(int k, P s, const vector<P> &c) {
    cout << c.size() << ' ' << k << '\n' << s.first << ' ' << s.second << '\n';
    for (auto [x, y] : c) cout << x << ' ' << y << '\n';
}

bool edge(int c) {
    const long long B = 1000000000;
    switch (c) {
        case 1: print(2, {1, 1}, {{3, 1}, {1, 2}, {3, 2}}); return true;
        case 2: print(1, {0, 1}, {{-1, 1}, {1, 1}}); return true;
        case 3:
            print(3, {735867677, 193944314},
                  {{586260100, -192321079}, {95834122, 802780784}, {418379342, -790013317}, {-445130206, 189801569},
                   {-354684803, -49687658}, {-204491568, -840249197}, {853829789, 470958158}, {-751917965, 762048217}});
            return true;
        case 4: print(1, {0, 0}, {{3, 4}}); return true;
        case 5: print(1, {0, 0}, {{1, 0}, {0, 2}, {-3, 0}, {0, -4}}); return true;
        case 6: print(4, {0, 0}, {{100, 0}, {101, 0}, {102, 0}, {103, 0}}); return true;
        case 7: print(4, {0, 0}, {{100, 0}, {-100, 0}, {101, 0}, {-101, 0}}); return true;
        case 8: print(2, {B, B}, {{-B, -B}, {-B, B}, {B, -B}, {-B, -B + 1}, {0, 0}}); return true;
        case 9: {
            const long long X[16] = {10, 9, 7, 4, 0, -4, -7, -9, -10, -9, -7, -4, 0, 4, 7, 9};
            const long long Y[16] = {0, 4, 7, 9, 10, 9, 7, 4, 0, -4, -7, -9, -10, -9, -7, -4};
            vector<P> v;
            for (int i = 0; i < 16; ++i) v.push_back({X[i], Y[i]});
            print(3, {0, 0}, v);
            return true;
        }
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    int n, k;
    long long lo, hi;
    if (mode == "max") {
        n = 200000;
        int shape = seed % 4;
        k = shape == 0 ? (int)rnd(1, n) : shape == 1 ? 1 : shape == 2 ? n : 2;
        lo = shape == 3 ? 900000000 : -1000000000;
        hi = 1000000000;
    } else {
        n = (int)rnd(1, 10);
        k = (int)rnd(1, n);
        bool tiny = rnd(0, 1);
        lo = tiny ? -4 : -1000000000;
        hi = tiny ? 4 : 1000000000;
    }
    P s = mode == "max" && seed % 4 == 3 ? P{0, 0} : P{rnd(lo, hi), rnd(lo, hi)};
    set<P> used = {s};
    vector<P> c;
    while ((int)c.size() < n) {
        P p{rnd(lo, hi), rnd(lo, hi)};
        if (used.insert(p).second) c.push_back(p);
    }
    print(k, s, c);
    return 0;
}
