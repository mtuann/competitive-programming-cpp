// Test generator for CF 1213G Path Queries.
// Limits: 1 <= n, m <= 2 * 10^5, the edges form a tree, 1 <= w_i, q_i <= 2 * 10^5.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n = 1..8, a random tree with weights 1..5 (many ties), m = 1..8 queries in 1..6
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = m = 2 * 10^5; by (seed - 1) % 3: a random tree with random weights; a path with
//          random weights (KRT of depth up to n - 1); a star with every weight 2 * 10^5 and every query
//          2 * 10^5 (the answer n(n-1)/2 ~ 2 * 10^10 needs long long)
// Edge cases:
//   1. n = 1, no edges (the second sample)
//   2. the first sample
//   3. the third sample
//   4. n = 2, w = 2 * 10^5, queries 1, 199999, 200000
//   5. a path 1-2-...-8 with weights 1..7 in order, queries 1..8
//   6. a path whose weights decrease 7..1, queries 1..8
//   7. a star of 7 leaves, all weights 3, queries 2, 3, 4
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <numeric>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
int rnd(int lo, int hi) { return lo + (int)(rng() % (unsigned long long)(hi - lo + 1)); }

struct E { int u, v, w; };
void print(int n, const vector<E>& es, const vector<int>& qs) {
    string out = to_string(n) + " " + to_string(qs.size()) + "\n";
    for (auto& e : es) out += to_string(e.u) + " " + to_string(e.v) + " " + to_string(e.w) + "\n";
    for (size_t i = 0; i < qs.size(); ++i) out += to_string(qs[i]) + (i + 1 < qs.size() ? " " : "\n");
    fputs(out.c_str(), stdout);
}
// a random tree on 1..n with relabelled vertices; shape 0 random parents, 1 a path
vector<E> tree(int n, int shape, int wlo, int whi) {
    vector<int> lab(n + 1);
    iota(lab.begin(), lab.end(), 0);
    shuffle(lab.begin() + 1, lab.end(), rng);
    vector<E> es;
    for (int i = 2; i <= n; ++i) {
        int p = shape == 1 ? i - 1 : rnd(1, i - 1);
        if (rnd(0, 1)) es.push_back({lab[i], lab[p], rnd(wlo, whi)});
        else es.push_back({lab[p], lab[i], rnd(wlo, whi)});
    }
    shuffle(es.begin(), es.end(), rng);
    return es;
}

bool edge(int id) {
    vector<E> es;
    vector<int> qs;
    switch (id) {
    case 1: print(1, {}, {1, 2}); return true;
    case 2: print(7, {{1, 2, 1}, {3, 2, 3}, {2, 4, 1}, {4, 5, 2}, {5, 7, 4}, {3, 6, 2}}, {5, 2, 3, 4, 1}); return true;
    case 3: print(3, {{1, 2, 1}, {2, 3, 2}}, {1, 3, 2}); return true;
    case 4: print(2, {{1, 2, 200000}}, {1, 199999, 200000}); return true;
    case 5:
    case 6:
        for (int i = 1; i < 8; ++i) es.push_back({i, i + 1, id == 5 ? i : 8 - i});
        for (int q = 1; q <= 8; ++q) qs.push_back(q);
        print(8, es, qs);
        return true;
    case 7:
        for (int i = 2; i <= 8; ++i) es.push_back({1, i, 3});
        print(8, es, {2, 3, 4});
        return true;
    }
    return false;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed((unsigned long long)seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;

    if (mode == "max") {
        const int N = 200000, W = 200000;
        int shape = (int)((seed - 1) % 3);
        vector<int> qs(N);
        if (shape == 2) {
            vector<E> es;
            for (int i = 2; i <= N; ++i) es.push_back({1, i, W});
            fill(qs.begin(), qs.end(), W);
            print(N, es, qs);
        } else {
            for (auto& q : qs) q = rnd(1, W);
            print(N, tree(N, shape, 1, W), qs);
        }
        return 0;
    }
    int n = rnd(1, 8), m = rnd(1, 8);
    vector<int> qs(m);
    for (auto& q : qs) q = rnd(1, 6);
    print(n, tree(n, rnd(0, 1), 1, 5), qs);
    return 0;
}
