// Test generator for CSES Download Speed: 1 <= n <= 500, 1 <= m <= 1000 directed connections "a b c",
// 1 <= c <= 10^9 (self-loops and parallel connections are not excluded by the statement); max flow from 1 to n.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n 2..8, m 1..14; by seed % 3: c in 1..5, c up to 10^9, or a path-like graph with some backward edges
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 500, m = 1000, c up to 10^9; by seed % 4: random edges; 1 -> everything -> n (answer near 5 * 10^11);
//          a layered graph (BFS distance about 10, many phases); a long path 1 -> 2 -> ... -> n with chords
// Edge cases:
//   1. the statement sample (6)
//   2. n not reachable from 1 (0)
//   3. only edges into 1 and out of n, all pointing the wrong way (0)
//   4. n = 2 with 1000 parallel edges of capacity 10^9 (10^12, beyond 32 bits)
//   5. self-loops and an edge n -> 1 next to a bottleneck path (1)
//   6. the page's worked example: the second phase must send flow back along 2 -> 4 (3)
//   7. a single edge 1 -> 2 with c = 1 (1)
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

bool edge(int k) {
    switch (k) {
        case 1: print(4, {{1, 2, 3}, {2, 4, 2}, {1, 3, 4}, {3, 4, 5}, {4, 1, 3}}); break;
        case 2: print(5, {{1, 2, 7}, {2, 3, 7}, {4, 5, 7}, {5, 4, 2}}); break;
        case 3: print(4, {{2, 1, 5}, {3, 1, 5}, {4, 2, 5}, {4, 3, 5}, {2, 3, 1}}); break;
        case 4: print(2, vector<E>(1000, E{1, 2, CMAX})); break;
        case 5: print(4, {{1, 1, 9}, {4, 4, 9}, {4, 1, 9}, {1, 2, 9}, {2, 3, 1}, {3, 4, 9}}); break;
        case 6: print(6, {{1, 2, 2}, {1, 5, 3}, {2, 4, 2}, {2, 3, 1}, {3, 6, 3}, {4, 6, 2}, {5, 4, 1}}); break;
        case 7: print(2, {{1, 2, 1}}); break;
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
        int n = 500, m = 1000, kind = seed % 4;
        if (kind == 0) {
            for (int i = 0; i < m; ++i) es.push_back({(int)rnd(1, n), (int)rnd(1, n), rnd(1, CMAX)});
        } else if (kind == 1) {
            for (int v = 2; v < n && (int)es.size() + 2 <= m; ++v) es.push_back({1, v, CMAX}), es.push_back({v, n, CMAX});
            while ((int)es.size() < m) es.push_back({1, n, CMAX});
        } else if (kind == 2) {
            // 1, then 10 layers of 49 or 50 vertices, then n; edges only between neighbouring layers
            auto id = [&](int layer, int j) { return min(n - 1, 2 + layer * 50 + j); };
            for (int j = 0; j < 50; ++j) es.push_back({1, id(0, j), rnd(1, CMAX)});
            for (int j = 0; j < 50; ++j) es.push_back({id(9, j), n, rnd(1, CMAX)});
            while ((int)es.size() < m) {
                int l = (int)rnd(0, 8);
                es.push_back({id(l, (int)rnd(0, 49)), id(l + 1, (int)rnd(0, 49)), rnd(1, CMAX)});
            }
        } else {
            for (int v = 1; v < n; ++v) es.push_back({v, v + 1, rnd(1, CMAX)});
            while ((int)es.size() < m) {
                int u = (int)rnd(1, n - 1);
                es.push_back({u, min(n, u + (int)rnd(1, 5)), rnd(1, CMAX)});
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
        if (kind == 2 && rnd(0, 4) == 0) swap(a, b);
        es.push_back({a, b, rnd(1, cmax)});
    }
    print(n, es);
}
