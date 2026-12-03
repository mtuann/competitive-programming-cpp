// Test generator for VNOJ VMWTREE (Lai la cay khung): a tree on V <= 10^5 vertices with weights
// <= 10^9, Q <= 10^5 queries "1 u v" (path min), "2 u v" (path max), "3 u v" (reverse the
// weights along the path).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  V <= 9, Q <= 12, weights 1..10, random shape and labels, about one third reversals
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    V = Q = 10^5, weights up to 10^9, half the queries reversals; shape by seed % 4:
//          0 random tree, 1 a path (one chain, deep), 2 a caterpillar (many light chains),
//          3 a complete binary tree (O(log V) chains per path)
// Edge cases:
//   1. the statement sample (answers 5, 2, 2)
//   2. V = 1: every query has u = v
//   3. a path 1-2-...-6: reverse a prefix, a suffix and the whole path, query after each
//   4. a star: reversals through the centre (two vertices swap, the centre stays)
//   5. reversing the same path twice restores it; reversing (u, v) equals reversing (v, u)
//   6. weights 10^9 and 1, u = v reversals (no change)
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

struct Qr { int t, u, v; };

void print(int n, const vector<long long> &w, const vector<pair<int, int>> &es, const vector<Qr> &qs) {
    string out = to_string(n) + " " + to_string(qs.size()) + "\n";
    for (int i = 1; i <= n; ++i) out += to_string(w[i]) + (i < n ? " " : "\n");
    for (auto &e : es) out += to_string(e.first) + " " + to_string(e.second) + "\n";
    for (auto &q : qs) out += to_string(q.t) + " " + to_string(q.u) + " " + to_string(q.v) + "\n";
    fputs(out.c_str(), stdout);
}

// shape: 0 random, 1 path, 2 caterpillar, 3 complete binary; labels shuffled
vector<pair<int, int>> tree(int n, int shape) {
    vector<int> lab(n);
    iota(lab.begin(), lab.end(), 1);
    shuffle(lab.begin(), lab.end(), rng);
    vector<pair<int, int>> es;
    int spine = max(1, n / 2);
    for (int k = 1; k < n; ++k) {
        int p = shape == 0 ? (int)rnd(0, k - 1) : shape == 1 ? k - 1 : shape == 3 ? (k - 1) / 2
              : (k < spine ? k - 1 : (int)rnd(0, spine - 1));
        if (rng() % 2) es.push_back({lab[p], lab[k]});
        else es.push_back({lab[k], lab[p]});
    }
    shuffle(es.begin(), es.end(), rng);
    return es;
}

bool edge(int c) {
    switch (c) {
        case 1:
            print(8, {0, 2, 4, 1, 4, 7, 5, 2, 3}, {{1, 2}, {1, 3}, {2, 4}, {2, 5}, {3, 6}, {3, 7}, {3, 8}},
                  {{2, 6, 4}, {1, 4, 1}, {3, 7, 2}, {1, 6, 8}});
            break;
        case 2: print(1, {0, 7}, {}, {{1, 1, 1}, {3, 1, 1}, {2, 1, 1}}); break;
        case 3:
            print(6, {0, 1, 2, 3, 4, 5, 6}, {{1, 2}, {2, 3}, {3, 4}, {4, 5}, {5, 6}},
                  {{3, 1, 3}, {1, 1, 1}, {2, 3, 3}, {3, 6, 4}, {1, 4, 4}, {2, 6, 6}, {3, 1, 6},
                   {1, 1, 1}, {2, 6, 6}, {1, 2, 3}, {2, 1, 2}});
            break;
        case 4:
            print(5, {0, 9, 1, 2, 3, 4}, {{1, 2}, {1, 3}, {4, 1}, {5, 1}},
                  {{3, 2, 5}, {1, 2, 2}, {2, 5, 5}, {1, 1, 1}, {3, 3, 1}, {2, 3, 3}, {1, 1, 1}, {3, 4, 1}, {1, 1, 4}});
            break;
        case 5:
            print(7, {0, 1, 2, 3, 4, 5, 6, 7}, {{1, 2}, {1, 3}, {2, 4}, {2, 5}, {3, 6}, {6, 7}},
                  {{3, 4, 7}, {1, 4, 4}, {2, 7, 7}, {3, 4, 7}, {1, 4, 4}, {3, 7, 5}, {2, 5, 5}, {1, 7, 7},
                   {3, 5, 7}, {2, 1, 1}, {1, 3, 3}, {2, 6, 6}});
            break;
        case 6:
            print(4, {0, 1000000000, 1, 1000000000, 1}, {{1, 2}, {2, 3}, {3, 4}},
                  {{3, 2, 2}, {1, 1, 4}, {2, 1, 4}, {3, 1, 2}, {1, 1, 1}, {2, 2, 2}, {1, 1, 3}});
            break;
        default: return false;
    }
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    bool big = mode == "max";
    int n = big ? 100000 : (int)rnd(1, 9), q = big ? 100000 : (int)rnd(1, 12);
    int shape = big ? (int)(seed % 4) : (int)rnd(0, 3);
    long long maxw = big ? 1000000000 : 10;
    vector<long long> w(n + 1);
    for (int i = 1; i <= n; ++i) w[i] = rnd(1, maxw);
    vector<Qr> qs;
    for (int i = 0; i < q; ++i) {
        int t = big ? (rng() % 2 ? 3 : (int)rnd(1, 2)) : (int)rnd(1, 3);
        qs.push_back({t, (int)rnd(1, n), (int)rnd(1, n)});
    }
    print(n, w, tree(n, shape), qs);
    return 0;
}
