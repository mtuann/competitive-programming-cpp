// Test generator for Luogu P5632 (Template: Stoer-Wagner): "n m", then m lines "a b w" (vertices 1..n, positive
// weights). The graph is connected, n <= 600, m <= n(n-1)/2, the sum of all weights is at most 10^9. The kit never
// repeats a pair and never writes a self-loop (the bound on m suggests a simple graph).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n 2..10, a random spanning tree plus random extra pairs; by seed % 3: weights 1..5, weights 1..1000,
//          or a planted light cut between two halves (each half connected inside)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 600, by seed % 3: every pair (179700 edges, weights 1..5), two dense halves joined by a few light
//          edges, or a path (the "chain" subtask) with weights summing to about 10^9; vertex numbers shuffled
// Edge cases:
//   1. the sample (4)
//   2. n = 2, one edge of weight 10^9 (10^9)
//   3. a path 1-2-3-4-5 with weights 7 3 9 4 (3)
//   4. a star around vertex 1 with weights 6 2 8 (2)
//   5. 1-3 (10), 2-4 (10), 3-4 (1): index-order phases would answer 10 (1)
//   6. the worked example of the topic page (4)
//   7. the complete graph on 12 vertices, every weight 7 (77)
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <numeric>
#include <random>
#include <set>
#include <string>
#include <tuple>
#include <utility>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }
typedef tuple<int, int, long long> E;

void print(int n, vector<E> es, bool relabel) {
    if (relabel) {
        vector<int> p(n + 1);
        iota(p.begin(), p.end(), 0);
        shuffle(p.begin() + 1, p.end(), rng);
        for (auto &[a, b, c] : es) a = p[a], b = p[b];
        shuffle(es.begin(), es.end(), rng);
    }
    string out = to_string(n) + " " + to_string(es.size()) + "\n";
    for (auto &[a, b, c] : es) out += to_string(a) + " " + to_string(b) + " " + to_string(c) + "\n";
    fputs(out.c_str(), stdout);
}

bool edge(int k) {
    switch (k) {
        case 1: print(4, {{1, 2, 5}, {1, 3, 1}, {2, 4, 1}, {3, 4, 2}, {2, 3, 1}, {1, 4, 2}}, false); break;
        case 2: print(2, {{1, 2, 1000000000}}, false); break;
        case 3: print(5, {{1, 2, 7}, {2, 3, 3}, {3, 4, 9}, {4, 5, 4}}, false); break;
        case 4: print(4, {{1, 2, 6}, {1, 3, 2}, {4, 1, 8}}, false); break;
        case 5: print(4, {{1, 3, 10}, {2, 4, 10}, {3, 4, 1}}, false); break;
        case 6:
            print(8, {{1, 2, 2}, {1, 5, 3}, {2, 3, 3}, {2, 5, 2}, {2, 6, 2}, {3, 4, 4},
                      {3, 7, 2}, {4, 7, 2}, {4, 8, 2}, {5, 6, 3}, {6, 7, 1}, {7, 8, 3}}, false);
            break;
        case 7: {
            vector<E> es;
            for (int a = 1; a <= 12; ++a)
                for (int b = a + 1; b <= 12; ++b) es.emplace_back(a, b, 7);
            print(12, es, false);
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
    vector<E> es;
    if (mode == "max") {
        int n = 600, kind = seed % 3;
        if (kind == 0) {
            for (int a = 1; a <= n; ++a)
                for (int b = a + 1; b <= n; ++b) es.emplace_back(a, b, rnd(1, 5));
        } else if (kind == 1) {
            for (int a = 1; a <= n; ++a)
                for (int b = a + 1; b <= n; ++b)
                    if ((a <= 300) == (b <= 300) && (b == a + 1 || rnd(0, 1))) es.emplace_back(a, b, rnd(1, 5));
            for (int k = 0; k < 9; ++k) es.emplace_back((int)rnd(1, 300), (int)rnd(301, 600), 1);
        } else {
            for (int v = 1; v < n; ++v) es.emplace_back(v, v + 1, rnd(1, 1600000));
        }
        print(n, es, true);
        return 0;
    }
    int n = (int)rnd(2, 10), kind = seed % 3;
    vector<int> half(n + 1);
    for (int v = 1; v <= n; ++v) half[v] = v > n / 2;
    set<pair<int, int>> used;
    auto weight = [&](int a, int b) {
        if (kind == 0) return rnd(1, 5);
        if (kind == 1) return rnd(1, 1000);
        return half[a] == half[b] ? rnd(5, 20) : rnd(1, 2);
    };
    auto add = [&](int a, int b) {
        if (a == b || used.count({min(a, b), max(a, b)})) return;
        used.insert({min(a, b), max(a, b)});
        es.emplace_back(a, b, weight(a, b));
    };
    if (kind == 2) {  // connect each half inside, then one light edge across
        for (int v = 2; v <= n; ++v)
            if (half[v] == half[v - 1]) add(v, (int)rnd(half[v] ? n / 2 + 1 : 1, v - 1));
        add(n / 2, n);
    } else {
        for (int v = 2; v <= n; ++v) add(v, (int)rnd(1, v - 1));
    }
    int extra = (int)rnd(0, n * (n - 1) / 2);
    for (int i = 0; i < extra; ++i) {
        int a = (int)rnd(1, n), b = (int)rnd(1, n);
        if (kind == 2 && half[a] != half[b] && rnd(0, 2)) continue;
        add(a, b);
    }
    print(n, es, true);
}
