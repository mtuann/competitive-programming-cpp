// Test generator for CSES 2134 Path Queries II: a tree on n <= 2 * 10^5 vertices with values 1..10^9, then
// q <= 2 * 10^5 queries "1 s x" (set the value of s to x) or "2 a b" (maximum on the path a - b).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n 1..10, q 1..12, values 1..10, a random shape (random parents, path, star, caterpillar, binary)
//          with shuffled ids, about one query in three an update
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = q = 2 * 10^5, values up to 10^9, ids shuffled; shape by seed % 4: a random tree, a path (one long
//          chain), a complete binary tree (log n light edges per path), a caterpillar (many short chains)
// Edge cases:
//   1. the statement sample (answers 4 3)
//   2. n = 1: a = b = 1, an update in between
//   3. a path 1-2-...-6 with decreasing values: answers at an endpoint, a = b, queries in both directions
//   4. a star: every path goes through the center, which holds the maximum, then is lowered
//   5. the answer is the LCA alone (the ends hold small values) and the last vertex of a chain
//   6. values 10^9 and 1, updates to the same vertex twice, the maximum moves after an update
//   7. the topic page's worked example (12 vertices, five chains) with its three queries, then the root set to
//      100 and the path 12 - 7, which does not contain the root (moving the deeper END instead of the deeper
//      chain HEAD climbs over the root)
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <numeric>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

struct Qr { int t; long long a, b; };

void print(int n, const vector<long long>& w, const vector<pair<int, int>>& es, const vector<Qr>& qs) {
    string out = to_string(n) + " " + to_string(qs.size()) + "\n";
    for (int i = 1; i <= n; ++i) out += to_string(w[i]) + (i < n ? " " : "\n");
    for (auto& e : es) out += to_string(e.first) + " " + to_string(e.second) + "\n";
    for (auto& q : qs) out += to_string(q.t) + " " + to_string(q.a) + " " + to_string(q.b) + "\n";
    fputs(out.c_str(), stdout);
}

// shape: 0 random, 1 path, 2 star, 3 caterpillar, 4 complete binary; ids shuffled when relabel
vector<pair<int, int>> tree(int n, int shape, bool relabel) {
    vector<int> lab(n);
    iota(lab.begin(), lab.end(), 1);
    if (relabel) shuffle(lab.begin(), lab.end(), rng);
    vector<pair<int, int>> es;
    int spine = max(1, n / 2);
    for (int k = 1; k < n; ++k) {
        int p = shape == 0 ? (int)rnd(0, k - 1) : shape == 1 ? k - 1 : shape == 2 ? 0 : shape == 4 ? (k - 1) / 2
              : (k < spine ? k - 1 : (int)rnd(0, spine - 1));
        if (relabel && rng() % 2) es.push_back({lab[k], lab[p]});
        else es.push_back({lab[p], lab[k]});
    }
    if (relabel) shuffle(es.begin(), es.end(), rng);
    return es;
}

bool edge(int c) {
    switch (c) {
        case 1: print(5, {0, 2, 4, 1, 3, 3}, {{1, 2}, {1, 3}, {2, 4}, {2, 5}}, {{2, 3, 5}, {1, 2, 2}, {2, 3, 5}}); break;
        case 2: print(1, {0, 7}, {}, {{2, 1, 1}, {1, 1, 3}, {2, 1, 1}}); break;
        case 3:
            print(6, {0, 6, 5, 4, 3, 2, 1}, {{1, 2}, {2, 3}, {3, 4}, {4, 5}, {5, 6}},
                  {{2, 6, 1}, {2, 1, 6}, {2, 4, 4}, {2, 3, 6}, {1, 1, 1}, {2, 6, 1}, {2, 2, 2}});
            break;
        case 4:
            print(6, {0, 9, 1, 2, 3, 4, 5}, {{1, 2}, {3, 1}, {1, 4}, {5, 1}, {1, 6}},
                  {{2, 2, 3}, {2, 5, 6}, {1, 1, 1}, {2, 2, 6}, {2, 4, 4}, {2, 1, 5}});
            break;
        case 5:
            print(7, {0, 1, 9, 1, 1, 1, 1, 1}, {{1, 2}, {2, 3}, {3, 4}, {2, 5}, {5, 6}, {6, 7}},
                  {{2, 4, 7}, {2, 3, 6}, {1, 2, 1}, {1, 7, 5}, {2, 4, 7}, {2, 1, 7}});
            break;
        case 6:
            print(4, {0, 1000000000, 1, 1, 1000000000}, {{1, 2}, {2, 3}, {3, 4}},
                  {{2, 2, 3}, {2, 1, 4}, {1, 4, 1}, {1, 4, 2}, {2, 3, 4}, {1, 1, 1}, {2, 1, 4}});
            break;
        case 7:
            print(12, {0, 5, 3, 8, 2, 7, 1, 4, 6, 9, 2, 3, 5},
                  {{1, 2}, {1, 3}, {2, 4}, {2, 5}, {4, 6}, {4, 7}, {5, 8}, {3, 9}, {3, 10}, {9, 11}, {6, 12}},
                  {{2, 8, 11}, {2, 12, 10}, {2, 7, 8}, {1, 9, 1}, {2, 8, 11}, {1, 1, 100}, {2, 12, 7}, {2, 7, 12}});
            break;
        default: return false;
    }
    return true;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    bool big = mode == "max";
    int n = big ? 200000 : (int)rnd(1, 10), q = big ? 200000 : (int)rnd(1, 12);
    int shape = big ? (int)(seed % 4 == 2 ? 4 : seed % 4) : (int)rnd(0, 4);
    long long maxw = big ? 1000000000 : 10;
    vector<long long> w(n + 1);
    for (int i = 1; i <= n; ++i) w[i] = rnd(1, maxw);
    vector<Qr> qs;
    for (int i = 0; i < q; ++i) {
        if (rnd(0, 2) == 0) qs.push_back({1, rnd(1, n), rnd(1, maxw)});
        else qs.push_back({2, rnd(1, n), rnd(1, n)});
    }
    print(n, w, tree(n, shape, true), qs);
    return 0;
}
