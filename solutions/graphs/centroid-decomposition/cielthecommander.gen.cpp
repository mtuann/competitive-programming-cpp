// Test generator for Codeforces 321C Ciel the Commander: a tree on 2 <= n <= 10^5 vertices.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n 2..10, a random tree of a random shape (random parents, path, star, caterpillar, complete binary)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 10^5; by seed % 3: a path (the deepest centroid tree, 17 letters), a random tree,
//          or a caterpillar; vertices relabelled at random
// Edge cases:
//   1-2. the statement samples (star, path of 10)
//   3. n = 2
//   4. a path of 64 vertices (7 levels; the length is 63 + rnd(0, 1), and seed 4 gives 64)
//   5. a complete binary tree of 127 vertices
//   6. a "broom": a path of 40 vertices ending in a star of 40 leaves
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <numeric>
#include <random>
#include <string>
#include <utility>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

// kind: 0 random parent, 1 path, 2 star, 3 caterpillar, 4 complete binary
void print(int n, int kind, bool relabel) {
    vector<pair<int, int>> e;
    for (int v = 2; v <= n; ++v) {
        int p;
        if (kind == 0) p = (int)rnd(1, v - 1);
        else if (kind == 1) p = v - 1;
        else if (kind == 2) p = 1;
        else if (kind == 3) p = v % 2 == 0 ? max(1, v - 2) : v - 1;
        else p = v / 2;
        e.push_back({p, v});
    }
    vector<int> lab(n + 1);
    iota(lab.begin(), lab.end(), 0);
    if (relabel) shuffle(lab.begin() + 1, lab.end(), rng), shuffle(e.begin(), e.end(), rng);
    string out = to_string(n) + "\n";
    for (auto [a, b] : e) {
        if (relabel && rnd(0, 1)) swap(a, b);
        out += to_string(lab[a]) + " " + to_string(lab[b]) + "\n";
    }
    fputs(out.c_str(), stdout);
}

bool edge(int c) {
    switch (c) {
        case 1: print(4, 2, false); break;
        case 2: print(10, 1, false); break;
        case 3: print(2, 1, false); break;
        case 4: print(63 + (int)rnd(0, 1), 1, true); break;
        case 5: print(127, 4, true); break;
        case 6: {
            string out = "80\n";
            for (int v = 2; v <= 40; ++v) out += to_string(v - 1) + " " + to_string(v) + "\n";
            for (int v = 41; v <= 80; ++v) out += "40 " + to_string(v) + "\n";
            fputs(out.c_str(), stdout);
            break;
        }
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
        print(100000, kind == 0 ? 1 : kind == 1 ? 0 : 3, true);
        return 0;
    }
    print((int)rnd(2, 10), (int)rnd(0, 4), true);
    return 0;
}
