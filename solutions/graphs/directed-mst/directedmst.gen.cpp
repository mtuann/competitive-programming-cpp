// Generator for Library Checker "Directed MST" (simple digraph, every vertex reachable from S, 0-based).
// Usage: ./gen <seed> [small|edge|max]
// Edge cases (./gen k edge, k = 1..10; exit code 3 after the last):
//   1  N = 1, M = 0: X = 0, the only parent is S itself
//   2  N = 2, one edge from S
//   3  the statement's sample 1 (S = 0)
//   4  the statement's sample 2 (S = 3, two cycles)
//   5  every weight 0
//   6  complete digraph on 6 vertices, every weight 10^9: X = 5 * 10^9 does not fit in int
//   7  the page's worked example in 0-based form (two cycles, then a cycle of contracted vertices), X = 17
//   8  the cheapest edges all enter S (they must never be used), S = 2
//   9  a cycle whose cheapest entry from outside enters a different vertex than its cheapest in-edge
//  10  a path from S with heavy edges and cheap back edges (one long cycle, entered at the far end)
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <set>
#include <string>
#include <tuple>
#include <utility>
#include <vector>

using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

struct E { int a, b; long long c; };

void print(int n, int s, vector<E> e, bool shuf = true) {
    if (shuf) shuffle(e.begin(), e.end(), rng);
    cout << n << ' ' << e.size() << ' ' << s << '\n';
    for (auto& x : e) cout << x.a << ' ' << x.b << ' ' << x.c << '\n';
}

// A random arborescence from s (so everything is reachable) plus extra distinct edges up to m in total.
vector<E> graph(int n, int s, int m, long long lo, long long hi) {
    vector<int> order(n);
    for (int i = 0; i < n; ++i) order[i] = i;
    shuffle(order.begin(), order.end(), rng);
    for (int i = 0; i < n; ++i)
        if (order[i] == s) swap(order[i], order[0]);
    set<pair<int, int>> used;
    vector<E> e;
    for (int i = 1; i < n; ++i) {
        int p = order[rnd(max(0, i - 3), i - 1)];  // near the previous vertices: long paths, deep trees
        if (rng() % 2) p = order[rnd(0, i - 1)];
        used.insert({p, order[i]});
        e.push_back({p, order[i], rnd(lo, hi)});
    }
    long long cap = (long long)n * (n - 1);
    while ((long long)e.size() < min<long long>(m, cap)) {
        int a = (int)rnd(0, n - 1), b = (int)rnd(0, n - 1);
        if (a == b || !used.insert({a, b}).second) continue;
        e.push_back({a, b, rnd(lo, hi)});
    }
    return e;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") {
        vector<E> e;
        switch (seed) {
            case 1: print(1, 0, {}); break;
            case 2: print(2, 1, {{1, 0, 7}}); break;
            case 3: print(4, 0, {{0, 1, 10}, {0, 2, 10}, {0, 3, 3}, {3, 2, 4}}, false); break;
            case 4:
                print(7, 3, {{3, 1, 10}, {1, 2, 1}, {2, 0, 1}, {0, 1, 1}, {2, 6, 10}, {6, 4, 1}, {4, 5, 1}, {5, 6, 1}}, false);
                break;
            case 5: print(6, 4, graph(6, 4, 12, 0, 0)); break;
            case 6:
                for (int a = 0; a < 6; ++a)
                    for (int b = 0; b < 6; ++b)
                        if (a != b) e.push_back({a, b, 1000000000});
                print(6, 5, e);
                break;
            case 7:
                print(6, 0, {{0, 1, 8}, {0, 2, 9}, {1, 2, 2}, {2, 3, 1}, {3, 1, 3}, {3, 4, 4}, {4, 5, 2}, {5, 4, 1}, {1, 5, 7}, {5, 2, 3}});
                break;
            case 8: print(5, 2, {{0, 2, 0}, {1, 2, 0}, {3, 2, 0}, {4, 2, 0}, {2, 0, 9}, {0, 1, 5}, {1, 3, 4}, {2, 4, 8}, {3, 4, 6}}); break;
            case 9: print(5, 0, {{0, 1, 50}, {0, 3, 9}, {1, 2, 1}, {2, 3, 2}, {3, 1, 3}, {3, 4, 4}, {0, 4, 3}}); break;
            case 10:
                for (int i = 1; i < 7; ++i) e.push_back({i - 1, i, 100}), e.push_back({i, i - 1, 1});
                print(7, 0, e);
                break;
            default: return 3;
        }
        return 0;
    }
    if (mode == "max") {
        int n = 200000, m = 200000, s = (int)rnd(0, n - 1), shape = (int)((seed - 1) % 4);
        if (shape == 0) { print(n, s, graph(n, s, m, 0, 1000000000)); return 0; }
        if (shape == 1) {  // path from s, heavy forward and cheap backward edges: deep nested contractions
            n = 100000;
            vector<int> p(n);
            for (int i = 0; i < n; ++i) p[i] = i;
            shuffle(p.begin(), p.end(), rng);
            for (int i = 0; i < n; ++i)
                if (p[i] == s % n) swap(p[i], p[0]);
            vector<E> e;
            for (int i = 1; i < n; ++i) e.push_back({p[i - 1], p[i], 1000000000}), e.push_back({p[i], p[i - 1], rnd(0, 5)});
            e.push_back({p[0], p[n - 1], 999999999});
            print(n, p[0], e);
            return 0;
        }
        if (shape == 2) { print(n, s, graph(n, s, m, 0, 1)); return 0; }  // many ties
        print(n, s, graph(n, s, m, 999999000, 1000000000));                // near the maximum weight
        return 0;
    }
    int n = (int)rnd(1, 6), s = (int)rnd(0, n - 1);
    int m = (int)rnd(n - 1, min(n * (n - 1), 11));
    print(n, s, graph(n, s, m, 0, rng() % 2 ? 3 : 1000000000));
    return 0;
}
