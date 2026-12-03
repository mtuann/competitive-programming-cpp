// Test generator for AOJ GRL_6_A Maximum Flow: 2 <= |V| <= 100, 1 <= |E| <= 1000 directed edges "u v c" with
// vertices 0..|V|-1 (source 0, sink |V| - 1) and 0 <= c <= 10000.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  |V| 2..8, |E| 1..14; by seed % 3: c in 0..5, c up to 10000, or mostly forward edges u -> u + 1
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    |V| = 100, |E| = 1000; by seed % 4: random edges; a dense DAG u -> v (u < v); layered (10 layers of 10);
//          a tangle with many small capacities (push-relabel relabels a lot)
// Edge cases:
//   1. the statement sample (3)
//   2. |V| = 2 with one edge of capacity 0 (0)
//   3. the sink cannot be reached (0)
//   4. edges only into the source and out of the sink (0)
//   5. a self-loop and antiparallel edges next to a bottleneck (2)
//   6. |V| = 2 with 1000 parallel edges of capacity 10000 (10^7)
//   7. the topic page's worked example renumbered 0..5 (3)
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

struct E { int u, v; long long c; };

void print(int n, const vector<E> &es) {
    string out = to_string(n) + " " + to_string(es.size()) + "\n";
    for (auto &e : es) out += to_string(e.u) + " " + to_string(e.v) + " " + to_string(e.c) + "\n";
    fputs(out.c_str(), stdout);
}

const long long CMAX = 10000;

bool edge(int k) {
    switch (k) {
        case 1: print(4, {{0, 1, 2}, {0, 2, 1}, {1, 2, 1}, {1, 3, 1}, {2, 3, 2}}); break;
        case 2: print(2, {{0, 1, 0}}); break;
        case 3: print(4, {{0, 1, 5}, {1, 0, 5}, {2, 3, 5}}); break;
        case 4: print(3, {{1, 0, 5}, {2, 1, 5}, {2, 0, 5}}); break;
        case 5: print(4, {{1, 1, 9}, {0, 1, 9}, {1, 2, 2}, {2, 1, 9}, {2, 3, 9}, {3, 2, 9}}); break;
        case 6: print(2, vector<E>(1000, E{0, 1, CMAX})); break;
        case 7: print(6, {{0, 1, 2}, {0, 4, 3}, {1, 3, 2}, {1, 2, 1}, {2, 5, 3}, {3, 5, 2}, {4, 3, 1}}); break;
        default: return false;
    }
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<E> es;
    if (mode == "max") {
        int n = 100, m = 1000, kind = seed % 4;
        for (int i = 0; i < m; ++i) {
            int u, v;
            long long c = rnd(0, CMAX);
            if (kind == 0) u = (int)rnd(0, n - 1), v = (int)rnd(0, n - 1);
            else if (kind == 1) {
                u = (int)rnd(0, n - 2), v = (int)rnd(u + 1, n - 1);
            } else if (kind == 2) {
                int l = (int)rnd(0, 10);  // layer 0 = {0}, layers 1..9 = 10 vertices each (1..90), layer 10 = {99}
                auto at = [&](int layer) { return layer == 0 ? 0 : (layer == 10 ? n - 1 : 1 + (layer - 1) * 10 + (int)rnd(0, 9)); };
                if (l == 10) l = 9;
                u = at(l), v = at(l + 1);
            } else {
                u = (int)rnd(0, n - 1), v = (int)rnd(0, n - 1);
                c = rnd(0, 3);
            }
            es.push_back({u, v, c});
        }
        print(n, es);
        return 0;
    }
    int n = (int)rnd(2, 8), m = (int)rnd(1, 14), kind = seed % 3;
    long long cmax = kind == 1 ? CMAX : 5;
    for (int i = 0; i < m; ++i) {
        int u, v;
        if (kind == 2 && rnd(0, 2)) u = (int)rnd(0, n - 2), v = u + 1;
        else u = (int)rnd(0, n - 1), v = (int)rnd(0, n - 1);
        es.push_back({u, v, rnd(0, cmax)});
    }
    print(n, es);
}
