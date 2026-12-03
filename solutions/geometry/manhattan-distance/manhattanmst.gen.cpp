// Test generator for Library Checker Manhattan MST: 1 <= N <= 2e5, 0 <= x, y <= 1e9, duplicates allowed.
// Prints N, then N lines "x y".
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  N <= 12, coordinates in [0, r] with r <= 4 (many duplicates, ties and points on octant borders)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = 2e5; shape by seed % 4: 0 uniform in the full box; 1 clusters of up to 20 points in 11 x 11 squares
//          (like the official many_cluster test); 2 points on the diagonals y = x and y = 1e9 - x (every pair sits
//          on an octant border); 3 a 447 x 447 grid with step 2236068 (huge numbers of equal-weight edges)
// Edge cases:
//   1. N = 1: print 0 and no edges
//   2. the official sample (contains a duplicate point)
//   3. N = 5 copies of one point: total 0
//   4. the four corners of the box: total 3e9 overflows int (one edge, 1e9, still fits)
//   5. a horizontal line in shuffled order (the nearest neighbour lies on an octant border, angle 0)
//   6. a vertical line in shuffled order (angle 90)
//   7. the 45-degree diagonal in shuffled order (angle 45, the border between two octants)
//   8. a 4 x 4 grid with step 1 (all ties)
//   9. a point surrounded by 8 points at distance 2, one in each octant direction, at border angles
//  10. 30 points alternating between the corners (0, 0) and (1e9, 1e9) with duplicates: total 2e9
//  11. 1000 far-apart points on a line with step 1e6: total near 1e9; 200 points spread over the box: total > 2^31
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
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

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    vector<P> v;
    if (mode == "edge") {
        switch (seed) {
            case 1: v = {{rnd(0, L), rnd(0, L)}}; break;
            case 2: v = {{3, 8}, {4, 9}, {2, 1}, {10, 5}, {4, 9}, {2, 0}}; break;
            case 3: v.assign(5, {7, 7}); break;
            case 4: v = {{0, 0}, {L, L}, {0, L}, {L, 0}}; break;
            case 5: for (int i = 0; i < 12; ++i) v.push_back({i * 3, 5}); shuffle(v.begin(), v.end(), rng); break;
            case 6: for (int i = 0; i < 12; ++i) v.push_back({5, i * 3}); shuffle(v.begin(), v.end(), rng); break;
            case 7: for (int i = 0; i < 12; ++i) v.push_back({i * 2, i * 2}); shuffle(v.begin(), v.end(), rng); break;
            case 8: for (int i = 0; i < 4; ++i) for (int j = 0; j < 4; ++j) v.push_back({i, j}); break;
            case 9:
                v = {{10, 10}};
                for (auto [dx, dy] : vector<P>{{2, 0}, {1, 1}, {0, 2}, {-1, 1}, {-2, 0}, {-1, -1}, {0, -2}, {1, -1}}) v.push_back({10 + dx, 10 + dy});
                shuffle(v.begin(), v.end(), rng);
                break;
            case 10: for (int i = 0; i < 30; ++i) v.push_back(i % 2 ? P{L, L} : P{0, 0}); break;
            case 11:
                for (int i = 0; i < 1000; ++i) v.push_back({i * 1000000LL, 0});
                for (int i = 0; i < 200; ++i) v.push_back({rnd(0, L), rnd(0, L)});
                shuffle(v.begin(), v.end(), rng);
                break;
            default: return 3;
        }
        print(v);
        return 0;
    }
    if (mode == "max") {
        int n = 200000;
        switch (seed % 4) {
            case 0: for (int i = 0; i < n; ++i) v.push_back({rnd(0, L), rnd(0, L)}); break;
            case 1:
                while ((int)v.size() < n) {
                    int m = min<long long>(rnd(1, 20), n - v.size());
                    long long bx = rnd(0, L - 10), by = rnd(0, L - 10);
                    for (int i = 0; i < m; ++i) v.push_back({bx + rnd(0, 10), by + rnd(0, 10)});
                }
                shuffle(v.begin(), v.end(), rng);
                break;
            case 2: for (int i = 0; i < n; ++i) { long long t = rnd(0, L); v.push_back(i % 2 ? P{t, t} : P{t, L - t}); } break;
            default:
                for (int i = 0; i < 447 && (int)v.size() < n; ++i)
                    for (int j = 0; j < 447 && (int)v.size() < n; ++j) v.push_back({i * 2236068LL, j * 2236068LL});
                shuffle(v.begin(), v.end(), rng);
                break;
        }
        print(v);
        return 0;
    }
    int n = rnd(1, 12);
    long long r = rnd(1, 4);
    for (int i = 0; i < n; ++i) v.push_back({rnd(0, r), rnd(0, r)});
    print(v);
    return 0;
}
