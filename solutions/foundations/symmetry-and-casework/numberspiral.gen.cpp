// Test generator for CSES 1071 Number Spiral (1 <= t <= 1e5, 1 <= y, x <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints t, then t lines "y x".
//   small  t <= 10 queries with y, x <= 12, often a query and its reflection (x, y) next to each other
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    t = 1e5; shape by seed % 3: 0 random y, x up to 1e9, 1 corners of the largest layers
//          ((z, z), (1, z), (z, 1) with z near 1e9), 2 one coordinate 1e9, the other random
// Edge cases (the brute force walks O(z) per query, so edge coordinates stay at most 1e6):
//   1. the CSES sample
//   2. (1, 1) alone: layer 1, the only cell that is both cases' corner and the spiral's start
//   3. every cell of the 6 x 6 corner: both parities, the diagonal, row 1 and column 1
//   4. the diagonal (k, k) for k = 1..30: the cells two strict cases "x > y" / "y > x" miss
//   5. the ends of each layer, (1, k) and (k, 1) for k = 1..30: where the parity decides the direction
//   6. a cell and its reflection, (y, x) then (x, y): an odd layer swapped back, or not
//   7. around the int limit: z = 46340, 46341, 50000 at their three corners (z * z > 2^31 - 1 from 46341)
//   8. z near 1e6 at both parities and all three corners (answers near 1e12)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <utility>
#include <vector>

using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<pair<long long, long long>> &q) {
    cout << q.size() << '\n';
    for (auto [y, x] : q) cout << y << ' ' << x << '\n';
}

void corners(vector<pair<long long, long long>> &q, long long z) {
    q.push_back({z, z});
    q.push_back({1, z});
    q.push_back({z, 1});
}

bool edge(int c) {
    vector<pair<long long, long long>> q;
    switch (c) {
        case 1: q = {{2, 3}, {1, 1}, {4, 2}}; break;
        case 2: q = {{1, 1}}; break;
        case 3:
            for (int y = 1; y <= 6; ++y)
                for (int x = 1; x <= 6; ++x) q.push_back({y, x});
            break;
        case 4:
            for (int k = 1; k <= 30; ++k) q.push_back({k, k});
            break;
        case 5:
            for (int k = 1; k <= 30; ++k) q.push_back({1, k}), q.push_back({k, 1});
            break;
        case 6: q = {{2, 3}, {3, 2}, {3, 7}, {7, 3}, {8, 2}, {2, 8}, {5, 4}, {4, 5}, {9, 9}}; break;
        case 7:
            for (long long z : {46340LL, 46341LL, 50000LL}) corners(q, z);
            break;
        case 8:
            for (long long z : {999999LL, 1000000LL}) corners(q, z);
            q.push_back({1000000, 999999});
            q.push_back({999999, 1000000});
            break;
        default: return false;
    }
    print(q);
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    const long long B = 1000000000;
    vector<pair<long long, long long>> q;
    if (mode == "max") {
        const int T = 100000;
        int shape = seed % 3;
        while ((int)q.size() < T) {
            if (shape == 0) {
                q.push_back({rnd(1, B), rnd(1, B)});
            } else if (shape == 1) {
                long long z = B - rnd(0, 10);
                long long k = rnd(0, 2);
                q.push_back(k == 0 ? make_pair(z, z) : k == 1 ? make_pair(1LL, z) : make_pair(z, 1LL));
            } else {
                long long v = rnd(1, B);
                q.push_back(rnd(0, 1) ? make_pair(B, v) : make_pair(v, B));
            }
        }
    } else {
        int t = (int)rnd(1, 10);
        while ((int)q.size() < t) {
            long long y = rnd(1, 12), x = rnd(1, 12);
            q.push_back({y, x});
            if (rnd(0, 1) && (int)q.size() < t) q.push_back({x, y});
        }
    }
    print(q);
    return 0;
}
