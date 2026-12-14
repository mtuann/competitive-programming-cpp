// Test generator for Luogu P4897 (Template: Gomory-Hu Tree): "n m", m lines "u v w" (vertices 0..n, an undirected
// connected graph, 0 <= w <= 10^4), then Q and Q lines "u v" with u != v. Print the minimum cut of each pair.
// Limits: 1 <= n <= 500, 0 <= m <= 1500, 0 <= Q <= 10^5. The kit keeps the graph connected (the statement says so),
// allows parallel edges and never writes a self-loop.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n + 1 = 2..9 vertices, a random spanning tree plus extra edges, weights 0..5 or 0..10^4, 1..15 queries
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 500, m = 1500, Q = 10^5; by seed % 3: random weights, a cycle with weight-0 chords, or two dense
//          halves joined by 3 light edges; vertex numbers shuffled
// Edge cases:
//   1. the sample (3 4 4)
//   2. n = 1: two vertices, one edge of weight 0 (0)
//   3. the star 0-3, 1-3, 2-3 with weight 1 (every pair 1)
//   4. the topic's 6-vertex worked example (Wikipedia's), all 15 pairs both ways
//   5. a path 0-1-2-3-4 with weights 5 1 4 2, all pairs (path minimum)
//   6. parallel edges 0-1 (3 times weight 10^4) and 1-2 (weight 1)
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <numeric>
#include <random>
#include <string>
#include <tuple>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }
typedef tuple<int, int, int> E;

void print(int n, vector<E> es, vector<pair<int, int>> qs, bool relabel) {
    if (relabel) {
        vector<int> p(n + 1);
        iota(p.begin(), p.end(), 0);
        shuffle(p.begin(), p.end(), rng);
        for (auto &[a, b, c] : es) a = p[a], b = p[b];
        for (auto &[a, b] : qs) a = p[a], b = p[b];
        shuffle(es.begin(), es.end(), rng);
    }
    string out = to_string(n) + " " + to_string(es.size()) + "\n";
    for (auto &[a, b, c] : es) out += to_string(a) + " " + to_string(b) + " " + to_string(c) + "\n";
    out += to_string(qs.size()) + "\n";
    for (auto &[a, b] : qs) out += to_string(a) + " " + to_string(b) + "\n";
    fputs(out.c_str(), stdout);
}

vector<pair<int, int>> all_pairs(int n) {
    vector<pair<int, int>> qs;
    for (int a = 0; a <= n; ++a)
        for (int b = 0; b <= n; ++b)
            if (a != b) qs.push_back({a, b});
    return qs;
}

bool edge(int k) {
    switch (k) {
        case 1: print(3, {{0, 1, 2}, {1, 2, 2}, {3, 1, 3}, {3, 2, 1}, {0, 2, 1}}, {{0, 3}, {1, 3}, {1, 2}}, false); break;
        case 2: print(1, {{0, 1, 0}}, {{0, 1}, {1, 0}}, false); break;
        case 3: print(3, {{0, 3, 1}, {1, 3, 1}, {2, 3, 1}}, all_pairs(3), false); break;
        case 4:
            print(5, {{0, 1, 1}, {0, 2, 7}, {1, 2, 1}, {1, 3, 3}, {1, 4, 2}, {2, 4, 4}, {3, 4, 1}, {3, 5, 6}, {4, 5, 2}}, all_pairs(5), false);
            break;
        case 5: print(4, {{0, 1, 5}, {1, 2, 1}, {2, 3, 4}, {3, 4, 2}}, all_pairs(4), false); break;
        case 6: print(2, {{0, 1, 10000}, {1, 0, 10000}, {0, 1, 10000}, {1, 2, 1}}, all_pairs(2), false); break;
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
    vector<pair<int, int>> qs;
    if (mode == "max") {
        int n = 500, m = 1500, kind = seed % 3, V = n + 1;
        if (kind == 0) {
            for (int v = 1; v < V; ++v) es.emplace_back(v, (int)rnd(0, v - 1), (int)rnd(0, 10000));
            while ((int)es.size() < m) {
                int a = (int)rnd(0, n), b = (int)rnd(0, n);
                if (a != b) es.emplace_back(a, b, (int)rnd(0, 10000));
            }
        } else if (kind == 1) {
            for (int v = 0; v < V; ++v) es.emplace_back(v, (v + 1) % V, (int)rnd(1, 10000));
            while ((int)es.size() < m) {
                int a = (int)rnd(0, n), b = (int)rnd(0, n);
                if (a != b) es.emplace_back(a, b, 0);
            }
        } else {
            int h = V / 2;
            for (int v = 1; v < h; ++v) es.emplace_back(v, (int)rnd(0, v - 1), (int)rnd(5000, 10000));
            for (int v = h + 1; v < V; ++v) es.emplace_back(v, (int)rnd(h, v - 1), (int)rnd(5000, 10000));
            for (int k = 0; k < 3; ++k) es.emplace_back((int)rnd(0, h - 1), (int)rnd(h, n), (int)rnd(1, 5));
            while ((int)es.size() < m) {
                int side = (int)rnd(0, 1);
                int a = side ? (int)rnd(h, n) : (int)rnd(0, h - 1), b = side ? (int)rnd(h, n) : (int)rnd(0, h - 1);
                if (a != b) es.emplace_back(a, b, (int)rnd(0, 10000));
            }
        }
        for (int i = 0; i < 100000; ++i) {
            int a = (int)rnd(0, n), b = (int)rnd(0, n - 1);
            if (b >= a) ++b;
            qs.push_back({a, b});
        }
        print(n, es, qs, true);
        return 0;
    }
    int n = (int)rnd(1, 8);
    int maxw = seed % 2 ? 5 : 10000;
    for (int v = 1; v <= n; ++v) es.emplace_back(v, (int)rnd(0, v - 1), (int)rnd(0, maxw));
    int extra = (int)rnd(0, 2 * n);
    for (int i = 0; i < extra; ++i) {
        int a = (int)rnd(0, n), b = (int)rnd(0, n);
        if (a != b) es.emplace_back(a, b, (int)rnd(0, maxw));
    }
    int q = (int)rnd(1, 15);
    for (int i = 0; i < q; ++i) {
        int a = (int)rnd(0, n), b = (int)rnd(0, n - 1);
        if (b >= a) ++b;
        qs.push_back({a, b});
    }
    print(n, es, qs, true);
}
