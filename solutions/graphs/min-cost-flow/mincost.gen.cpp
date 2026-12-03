// Test generator for VNOJ MINCOST: n <= 100 vertices, m undirected edges "u v c d" (each pair at
// most once), cost c <= 10^9, capacity d <= 30000, S units from s to f.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n 2..5, m <= 5 distinct pairs, c 0..6, d 1..2, S 0..4, s != f (the brute force tries
//          every flow on every edge)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 100; by seed % 3: a complete graph (m = 4950) with d up to 30000, c up to 10^6 and
//          S = 10^5; a sparse graph (m = 1000) with c up to 10^9, S = 10^4; or a layered graph
//          with S just above the max flow (answer -1)
// Edge cases:
//   1. the statement sample (cost 43)
//   2. S = 0 (cost 0, no lines)
//   3. no path from s to f (-1)
//   4. S one above the max flow (-1), and S equal to it
//   5. flow must use an edge against its listed direction (edges listed as "v u")
//   6. the cheapest path is too narrow, the rest goes on a costly one
//   7. zero-cost edges and a cycle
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

struct E { int u, v; long long c, d; };

void print(int n, long long need, int s, int f, vector<E> es) {
    string out = to_string(n) + " " + to_string(es.size()) + " " + to_string(need) + " " + to_string(s) + " " +
                 to_string(f) + "\n";
    for (auto &e : es)
        out += to_string(e.u) + " " + to_string(e.v) + " " + to_string(e.c) + " " + to_string(e.d) + "\n";
    fputs(out.c_str(), stdout);
}

// m distinct random pairs on n vertices, random orientation
vector<E> random_edges(int n, int m, long long maxc, long long mind, long long maxd) {
    set<pair<int, int>> used;
    vector<E> es;
    while ((int)es.size() < m) {
        int u = (int)rnd(1, n), v = (int)rnd(1, n);
        if (u == v || used.count({min(u, v), max(u, v)})) continue;
        used.insert({min(u, v), max(u, v)});
        es.push_back({u, v, rnd(0, maxc), rnd(mind, maxd)});
    }
    return es;
}

bool edge(int c) {
    switch (c) {
        case 1:
            print(6, 5, 1, 6, {{1, 2, 1, 2}, {1, 4, 3, 4}, {2, 3, 1, 4}, {2, 5, 5, 2}, {3, 4, 2, 4}, {3, 6, 1, 2},
                               {4, 6, 4, 1}, {5, 6, 6, 2}});
            break;
        case 2: print(3, 0, 1, 3, {{1, 2, 5, 1}, {2, 3, 5, 1}}); break;
        case 3: print(4, 1, 1, 4, {{1, 2, 1, 3}, {3, 4, 1, 3}}); break;
        case 4: print(4, 4, 1, 4, {{1, 2, 1, 2}, {2, 4, 1, 2}, {1, 3, 2, 1}, {3, 4, 2, 1}}); break;
        case 5: print(4, 3, 4, 1, {{1, 2, 1, 2}, {2, 4, 1, 2}, {1, 3, 2, 1}, {3, 4, 2, 1}}); break;
        case 6: print(4, 3, 1, 4, {{1, 2, 1, 1}, {2, 4, 1, 1}, {1, 3, 5, 3}, {3, 4, 5, 3}, {2, 3, 0, 2}}); break;
        case 7: print(4, 2, 1, 3, {{1, 2, 0, 2}, {2, 3, 0, 1}, {3, 4, 0, 2}, {4, 1, 0, 1}, {2, 4, 3, 2}}); break;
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
        int n = 100, kind = seed % 3;
        if (kind == 0) print(n, 100000, 1, n, random_edges(n, n * (n - 1) / 2, 1000000, 1, 30000));
        else if (kind == 1) print(n, 10000, (int)rnd(1, 50), (int)rnd(51, 100), random_edges(n, 1000, 1000000000, 1, 30000));
        else {
            // layers of 10 vertices: 1 -> layer 1 -> ... -> layer 9 -> 100... s = 1, f = 100
            vector<E> es;
            long long cut = 0;
            for (int v = 2; v <= 11; ++v) {
                long long d = rnd(1, 30000);
                cut += d;
                es.push_back({1, v, rnd(0, 1000), d});
            }
            for (int l = 0; l + 1 < 9; ++l)
                for (int a = 0; a < 10; ++a)
                    for (int b = 0; b < 10; ++b) es.push_back({2 + l * 10 + a, 2 + (l + 1) * 10 + b, rnd(0, 1000), 30000});
            for (int v = 82; v <= 91; ++v) es.push_back({v, 100, rnd(0, 1000), 30000});
            shuffle(es.begin(), es.end(), rng);
            print(n, seed % 2 ? cut + 1 : cut, 1, 100, es);
        }
        return 0;
    }
    int n = (int)rnd(2, 5);
    int m = (int)rnd(0, min(5, n * (n - 1) / 2));
    int s = (int)rnd(1, n), f;
    do f = (int)rnd(1, n); while (f == s);
    print(n, rnd(0, 4), s, f, random_edges(n, m, 6, 1, 2));
    return 0;
}
