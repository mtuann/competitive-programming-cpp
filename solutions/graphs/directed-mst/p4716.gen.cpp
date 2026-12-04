// Generator for Luogu P4716 (minimum arborescence rooted at r; -1 when impossible).
// Usage: ./gen <seed> [small|edge|max]
// Edge cases (./gen k edge, k = 1..12; exit code 3 after the last):
//   1  n = 1 with a self-loop: answer 0
//   2  n = 2, the only edge enters the root: -1
//   3  n = 2, parallel edges 1 -> 2 with weights 5, 3, 3: answer 3
//   4  the statement's graph with root 2: vertex 2 cannot reach the others (-1)
//   5  a cheap cycle 2 -> 3 -> 4 -> 2 entered only by a heavy edge 1 -> 2
//   6  a cheap cycle whose cheapest entry from outside goes into a different vertex than its cheapest in-edge
//   7  the page's worked example: two cycles in round 1, one in round 2, answer 17
//   8  complete digraph on 6 vertices, every weight 10^6 (answer 5 * 10^6)
//   9  edges into the root are the cheapest (they must be ignored): 2 -> 1 (1), 1 -> 2 (100)
//  10  every vertex has a self-loop of weight 1 and an edge from the root of weight 5
//  11  2 <-> 3 is a cycle with no edge from {1}: -1 although every vertex has an entering edge
//  12  the page's counterexample to growing from the root: 1 -> 2 (2), 1 -> 3 (10), 3 -> 2 (1), answer 11
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>

using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

struct E { int u, v; long long w; };

void print(int n, int r, const vector<E>& e) {
    cout << n << ' ' << e.size() << ' ' << r << '\n';
    for (auto& x : e) cout << x.u << ' ' << x.v << ' ' << x.w << '\n';
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") {
        vector<E> e;
        switch (seed) {
            case 1: print(1, 1, {{1, 1, 5}}); break;
            case 2: print(2, 1, {{2, 1, 7}}); break;
            case 3: print(2, 1, {{1, 2, 5}, {1, 2, 3}, {1, 2, 3}}); break;
            case 4: print(4, 2, {{1, 2, 3}, {1, 3, 1}, {4, 1, 2}, {4, 2, 2}, {3, 2, 1}, {3, 4, 1}}); break;
            case 5: print(4, 1, {{1, 2, 100}, {2, 3, 1}, {3, 4, 1}, {4, 2, 1}}); break;
            case 6: print(5, 1, {{1, 2, 50}, {1, 4, 9}, {2, 3, 1}, {3, 4, 2}, {4, 2, 3}, {4, 5, 4}, {1, 5, 3}}); break;
            case 7:
                print(6, 1, {{1, 2, 8}, {1, 3, 9}, {2, 3, 2}, {3, 4, 1}, {4, 2, 3}, {4, 5, 4}, {5, 6, 2}, {6, 5, 1},
                             {2, 6, 7}, {6, 3, 3}});
                break;
            case 8:
                for (int u = 1; u <= 6; ++u)
                    for (int v = 1; v <= 6; ++v)
                        if (u != v) e.push_back({u, v, 1000000});
                print(6, 3, e);
                break;
            case 9: print(2, 1, {{2, 1, 1}, {1, 2, 100}}); break;
            case 10:
                for (int v = 1; v <= 6; ++v) e.push_back({v, v, 1});
                for (int v = 2; v <= 6; ++v) e.push_back({1, v, 5});
                print(6, 1, e);
                break;
            case 11: print(3, 1, {{2, 3, 1}, {3, 2, 1}, {2, 1, 4}}); break;
            case 12: print(3, 1, {{1, 2, 2}, {1, 3, 10}, {3, 2, 1}}); break;
            default: return 3;
        }
        return 0;
    }
    if (mode == "max") {
        int n = 100, m = 10000, r = (int)rnd(1, n), shape = (int)((seed - 1) % 4);
        vector<E> e;
        if (shape == 1) {  // a heavy path from r plus cheap back edges: long cycles, many contraction rounds
            vector<int> p(n);
            for (int i = 0; i < n; ++i) p[i] = i + 1;
            shuffle(p.begin(), p.end(), rng);
            for (int i = 0; i < n; ++i)
                if (p[i] == r) swap(p[i], p[0]);
            for (int i = 1; i < n; ++i) e.push_back({p[i - 1], p[i], 1000000}), e.push_back({p[i], p[i - 1], rnd(1, 3)});
        }
        long long hi = shape == 2 ? 2 : 1000000;  // shape 2: weights 1..2, many ties
        while ((int)e.size() < m) {
            int u = (int)rnd(1, n), v = (int)rnd(1, n);
            if (shape == 3 && v == n) continue;  // shape 3: nothing enters n, answer -1 found only at the end
            e.push_back({u, v, rnd(1, hi)});
        }
        shuffle(e.begin(), e.end(), rng);
        print(n, r, e);
        return 0;
    }
    int n = (int)rnd(1, 6), r = (int)rnd(1, n), m = (int)rnd(0, 10);
    long long hi = rng() % 2 ? 5 : 1000000;
    vector<E> e;
    for (int i = 0; i < m; ++i) {
        int u = (int)rnd(1, n), v = rng() % 6 ? (int)rnd(1, n) : u;
        e.push_back({u, v, rnd(1, hi)});
    }
    if (rng() % 2)
        for (int v = 1; v <= n; ++v)
            if (v != r && rng() % 3) e.push_back({(int)rnd(1, n), v, rnd(1, hi)});
    shuffle(e.begin(), e.end(), rng);
    print(n, r, e);
    return 0;
}
