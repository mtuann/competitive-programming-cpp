// Test generator for Luogu P2479: 2 <= N <= 1e5, 0 <= X, Y <= 1e9, points distinct.
// Prints N, then N lines "X Y".
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  N <= 10 on a grid of side at most 7 (many equal coordinates and equal distances); readable
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = 1e5; shape by seed % 6: 0 uniform; 1 a 316 x 316 grid (every distance tied), then random points;
//          2 two far, dense clusters; 3 the lattice diamond |dx| + |dy| = R and its center (the center opens every
//          box); 4 one vertical line (all x equal); 5 a cluster whose distances grow geometrically, then a strip
// Edge cases:
//   1. N = 2 (the answer is 0)
//   2. the official sample
//   3. N = 3 on one vertical line: equal x everywhere
//   4. N = 3 on one horizontal line
//   5. the corners of the full box: distances up to 2 * 10^9
//   6. a diamond and its center: every distance from the center is equal, the answer is 0
//   7. a 5 x 5 grid with step 1
//   8. points at 0, 1, 2, 4, 8, ..., 2^29 on the diagonal
//   9. two far pairs: the nearest point is at distance 1, the farthest at almost 2 * 10^9
//  10. N = 2, opposite corners: the nearest distance itself is 2 * 10^9 (an initial "infinity" of 10^9 is too small)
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

void print(vector<P> v) {
    string out = to_string(v.size()) + '\n';
    for (auto& [x, y] : v) out += to_string(x) + ' ' + to_string(y) + '\n';
    cout << out;
}
vector<P> shuffled(const set<P>& s) {
    vector<P> v(s.begin(), s.end());
    shuffle(v.begin(), v.end(), rng);
    return v;
}

bool edge(int c) {
    switch (c) {
        case 1: print({{5, 7}, {0, 1}}); return true;
        case 2: print({{0, 0}, {1, 0}, {0, 1}, {1, 1}}); return true;
        case 3: print({{4, 0}, {4, 10}, {4, 3}}); return true;
        case 4: print({{0, 4}, {10, 4}, {3, 4}}); return true;
        case 5: print({{0, 0}, {L, L}, {0, L}, {L, 0}}); return true;
        case 6: {
            set<P> s{{10, 10}};
            for (int d = 0; d <= 5; ++d) s.insert({10 + d, 15 - d}), s.insert({10 - d, 15 - d}), s.insert({10 + d, 5 + d}), s.insert({10 - d, 5 + d});
            print(shuffled(s));
            return true;
        }
        case 7: {
            set<P> s;
            for (int i = 0; i < 25; ++i) s.insert({i / 5, i % 5});
            print(shuffled(s));
            return true;
        }
        case 8: {
            set<P> s{{0, 0}};
            for (int k = 0; k < 30; ++k) s.insert({1LL << k, 1LL << k});
            print(shuffled(s));
            return true;
        }
        case 9: print({{0, 0}, {0, 1}, {L, L}, {L, L - 1}}); return true;
        case 10: print({{0, 0}, {L, L}}); return true;
    }
    return false;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    set<P> s;
    if (mode == "max") {
        const size_t N = 100000;
        int shape = seed % 6;
        if (shape == 1)
            for (int i = 0; i < 316 * 316; ++i) s.insert({i / 316 * 1000, i % 316 * 1000});
        if (shape == 2)
            while (s.size() < N) s.insert(rng() % 2 ? P{rnd(0, 400), rnd(0, 400)} : P{L - rnd(0, 400), L - rnd(0, 400)});
        if (shape == 3) {
            const long long R = (N - 1) / 4, C = L / 2;
            s.insert({C, C});
            for (long long d = 0; d < R; ++d)
                s.insert({C + d, C + R - d}), s.insert({C + R - d, C - d}), s.insert({C - d, C - R + d}), s.insert({C - R + d, C + d});
        }
        if (shape == 4)
            while (s.size() < N) s.insert({12345, rnd(0, L)});
        if (shape == 5) {
            for (int k = 0; k < 29; ++k) s.insert({1LL << k, 0}), s.insert({0, 1LL << k});
            while (s.size() < N) s.insert({L - rnd(0, 20), rnd(0, L)});
        }
        while (s.size() < N) s.insert({rnd(0, L), rnd(0, L)});
        print(shuffled(s));
        return 0;
    }
    int r = rnd(1, 6), n = rnd(2, min(10, (r + 1) * (r + 1)));
    while ((int)s.size() < n) s.insert({rnd(0, r), rnd(0, r)});
    print(shuffled(s));
    return 0;
}
