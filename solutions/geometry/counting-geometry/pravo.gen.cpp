// Test generator for VN SPOJ PRAVO: 3 <= n <= 1500 distinct points, |x|, |y| <= 10^9; count the
// right triangles.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n 3..9; by seed % 3: coordinates in [-3, 3] (many right angles), in [-20, 20], or
//          points of a small grid scaled and shifted into the full range
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1500; by seed % 3: random points in the full range, a 39 x 39 grid (most triples
//          that can be right are; the answer is about 5.9 * 10^6), or a scaled grid at the range corners
// Edge cases:
//   1-3. the three statement samples (1, 0, 7)
//   4. all points on one line (0)
//   5. legs with reduced directions near 2 * 10^9 (the longest differences fit in int, just)
//   6. a right angle with axis-parallel legs and one with slope legs at the same vertex
//   7. a 2 x 2 square plus its center (4 + 4 = 8 triangles)
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <random>
#include <set>
#include <string>
#include <utility>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }
typedef pair<long long, long long> P;

void print(const vector<P> &p) {
    string out = to_string(p.size()) + "\n";
    for (auto &q : p) out += to_string(q.first) + " " + to_string(q.second) + "\n";
    fputs(out.c_str(), stdout);
}

vector<P> random_points(int n, long long lo, long long hi) {
    set<P> used;
    vector<P> p;
    while ((int)p.size() < n) {
        P q{rnd(lo, hi), rnd(lo, hi)};
        if (used.insert(q).second) p.push_back(q);
    }
    return p;
}

// n distinct points of a side x side grid, mapped to base + step * (i, j)
vector<P> grid_points(int n, int side, long long base, long long step) {
    vector<P> all;
    for (int i = 0; i < side; ++i)
        for (int j = 0; j < side; ++j) all.push_back({base + step * i, base + step * j});
    shuffle(all.begin(), all.end(), rng);
    all.resize(n);
    return all;
}

const long long L = 1000000000;

bool edge(int c) {
    switch (c) {
        case 1: print({{4, 2}, {2, 1}, {1, 3}}); break;
        case 2: print({{5, 0}, {2, 6}, {8, 6}, {5, 7}}); break;
        case 3: print({{-1, 1}, {-1, 0}, {0, 0}, {1, 0}, {1, 1}}); break;
        case 4: print({{-L, -L}, {0, 0}, {L, L}, {1, 1}, {-7, -7}}); break;
        case 5: {
            // A + (1999999997, 2) and A + (-2, 1999999997): right angle at A; plus the far corner
            long long ax = -L + 2, ay = -L;
            print({{ax, ay}, {ax + 1999999997, ay + 2}, {ax - 2, ay + 1999999997}, {L, L}, {-L, L}});
            break;
        }
        case 6: print({{0, 0}, {5, 0}, {0, 5}, {3, 4}, {-4, 3}, {-L, -L}}); break;
        case 7: print({{0, 0}, {2, 0}, {0, 2}, {2, 2}, {1, 1}}); break;
        default: return false;
    }
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        int kind = seed % 3;
        if (kind == 0) print(random_points(1500, -L, L));
        else if (kind == 1) print(grid_points(1500, 39, -19, 1));
        else print(grid_points(1500, 39, -L, 2 * L / 38));
        return 0;
    }
    int n = (int)rnd(3, 9), kind = seed % 3;
    if (kind == 0) print(random_points(n, -3, 3));
    else if (kind == 1) print(random_points(n, -20, 20));
    else print(grid_points(n, 4, -L + rnd(0, 5), rnd(1, (2 * L - 5) / 3)));
}
