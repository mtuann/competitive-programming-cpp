// Test generator for VN SPOJ FFLOW: 2 <= N <= 5000 vertices, 1 <= M <= 30000 undirected edges
// "A B C" with 1 <= C <= 10^9; parallel edges and self-loops are allowed; max flow from 1 to N.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  N 2..8, M 1..14 random edges (some self-loops and parallel edges); by seed % 3:
//          C in 1..5, C in 1..10^9, or a path-like graph with C in 1..10
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = 5000, M = 30000, C up to 10^9; by seed % 4: random edges, a layered graph
//          (50 layers of 100 vertices, edges between neighbouring layers), a long path with
//          chords (BFS levels near N), or random edges with C in 1..3 (many augmenting paths)
// Edge cases:
//   1. the statement sample (5)
//   2. N not reachable from 1 (0)
//   3. only self-loops (0)
//   4. N = 2 with 30000 parallel edges of capacity 10^9 (3 * 10^13, beyond 32 bits)
//   5. an edge listed as "N 1" (direction must not matter) plus a bottleneck path
//   6. a flow that must use an edge "backwards" compared to a greedy path (classic Dinic trap)
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

struct E { int a, b; long long c; };

void print(int n, const vector<E> &es) {
    string out = to_string(n) + " " + to_string(es.size()) + "\n";
    for (auto &e : es) out += to_string(e.a) + " " + to_string(e.b) + " " + to_string(e.c) + "\n";
    fputs(out.c_str(), stdout);
}

const long long CMAX = 1000000000;

bool edge(int c) {
    switch (c) {
        case 1: print(4, {{1, 2, 3}, {2, 3, 4}, {3, 1, 2}, {2, 2, 5}, {3, 4, 3}, {4, 3, 3}}); break;
        case 2: print(5, {{1, 2, 7}, {2, 3, 7}, {4, 5, 7}}); break;
        case 3: print(3, {{1, 1, 5}, {3, 3, 5}, {2, 2, CMAX}}); break;
        case 4: print(2, vector<E>(30000, E{1, 2, CMAX})); break;
        case 5: print(4, {{4, 1, 6}, {1, 2, 10}, {2, 3, 1}, {3, 4, 10}}); break;
        case 6: print(6, {{1, 2, 1}, {1, 3, 1}, {2, 4, 1}, {2, 5, 1}, {3, 4, 1}, {4, 6, 1}, {5, 6, 1}}); break;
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
        int n = 5000, m = 30000, kind = seed % 4;
        if (kind == 0 || kind == 3) {
            long long cmax = kind == 0 ? CMAX : 3;
            for (int i = 0; i < m; ++i) es.push_back({(int)rnd(1, n), (int)rnd(1, n), rnd(1, cmax)});
        } else if (kind == 1) {
            // vertex 1, 50 layers of 100 vertices (2..4999 cover 49.98 layers), vertex n
            auto id = [&](int layer, int j) { return min(n - 1, 2 + layer * 100 + j); };
            for (int j = 0; j < 100; ++j) es.push_back({1, id(0, j), rnd(1, CMAX)});
            for (int j = 0; j < 100; ++j) es.push_back({id(49, j), n, rnd(1, CMAX)});
            while ((int)es.size() < m) {
                int l = (int)rnd(0, 48);
                es.push_back({id(l, (int)rnd(0, 99)), id(l + 1, (int)rnd(0, 99)), rnd(1, CMAX)});
            }
        } else {
            for (int v = 1; v < n; ++v) es.push_back({v, v + 1, rnd(1, CMAX)});
            while ((int)es.size() < m) {
                int u = (int)rnd(1, n - 1);
                es.push_back({u, min(n, u + (int)rnd(1, 3)), rnd(1, CMAX)});
            }
        }
        shuffle(es.begin(), es.end(), rng);
        print(n, es);
        return 0;
    }
    int n = (int)rnd(2, 8), m = (int)rnd(1, 14), kind = seed % 3;
    long long cmax = kind == 1 ? CMAX : (kind == 0 ? 5 : 10);
    for (int i = 0; i < m; ++i) {
        int a, b;
        if (kind == 2 && rnd(0, 2)) a = (int)rnd(1, n - 1), b = a + 1;
        else a = (int)rnd(1, n), b = (int)rnd(1, n);
        if (rnd(0, 1)) swap(a, b);
        es.push_back({a, b, rnd(1, cmax)});
    }
    print(n, es);
}
