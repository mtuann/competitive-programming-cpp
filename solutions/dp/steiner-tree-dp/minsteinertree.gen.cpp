// Test generator for Luogu P6192: 1 <= n <= 100, 1 <= m <= 500, 1 <= k <= 10 distinct terminals, weights
// 1..1e6, the graph is connected; repeated edges and self-loops are allowed.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n <= 10, m <= 20, k <= 5, weights 1..20 (ties), some repeated edges and self-loops
//   edge   edge case number <seed> from the list below; exit code 3 after the last one (n <= 12 for the brute force)
//   max    n = 100, m = 500, k = 10; shape by seed % 4: 0 random weights 1..1e6; 1 a 10 x 10 grid plus random
//          chords, terminals on the border; 2 all weights 1e6 (huge ties); 3 a long path 1..100 with heavy chords,
//          terminals spread along it (long Dijkstra chains in every mask)
// Edge cases:
//   1. the official sample (answer 11)
//   2. n = 1, one self-loop, k = 1: answer 0
//   3. k = 1 on a larger graph: answer 0
//   4. k = n: every vertex is a terminal, the answer is the MST
//   5. a path with the terminals at both ends: the path length
//   6. the page's worked example: the optimum merges at the non-terminal 4 (12, while the MST of the terminal
//      distances is 14)
//   7. an "H": terminals 1, 2 hang on Steiner vertex 5, terminals 3, 4 on Steiner vertex 6, edge 5-6, all weight 1;
//      the direct terminal-terminal edges (3 and 4) are decoys: answer 5
//   8. parallel edges of weights 9, 1, 5 between the two terminals and a self-loop: answer 1
//   9. weights 1e6 on a path of 12 vertices, terminals at the ends and in the middle: 11e6
//  10. k = 10 terminals among 12 vertices
//  11. a cycle of 8 vertices, terminals 1, 5 and 3, edge 2-3 of weight 100: answer 33 (the tree avoids that edge)
//  12. a complete graph on 8 vertices with weight 1, k = 4: answer 3
//  13. a spider of three cherries: center 7, Steiner vertices 8, 9, 10 each holding two terminals (1, 2 / 3, 4 / 5, 6),
//      all weights 1: answer 9; adding one terminal at a time (a single terminal on one side of every merge) gives 10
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
int rnd(int lo, int hi) { return lo + (int)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(int n, const vector<tuple<int, int, int>>& e, const vector<int>& t) {
    printf("%d %d %d\n", n, (int)e.size(), (int)t.size());
    for (auto [u, v, w] : e) printf("%d %d %d\n", u, v, w);
    for (size_t i = 0; i < t.size(); ++i) printf("%d%c", t[i], i + 1 == t.size() ? '\n' : ' ');
}
vector<int> pick(int n, int k) {  // k distinct vertices in random order
    vector<int> p(n);
    iota(p.begin(), p.end(), 1);
    shuffle(p.begin(), p.end(), rng);
    p.resize(k);
    return p;
}
// a random connected graph: a random spanning tree, then extra edges up to m (repeats and loops if allowed)
vector<tuple<int, int, int>> connected(int n, int m, int W, bool loops) {
    vector<tuple<int, int, int>> e;
    vector<int> p(n);
    iota(p.begin(), p.end(), 1);
    shuffle(p.begin(), p.end(), rng);
    for (int i = 1; i < n; ++i) e.push_back({p[i], p[rnd(0, i - 1)], rnd(1, W)});
    while ((int)e.size() < m) {
        int u = rnd(1, n), v = rnd(1, n);
        if (u == v && !loops) continue;
        e.push_back({u, v, rnd(1, W)});
    }
    if (n == 1 && e.empty()) e.push_back({1, 1, rnd(1, W)});
    shuffle(e.begin(), e.end(), rng);
    return e;
}

int main(int argc, char** argv) {
    unsigned long long seed = argc > 1 ? strtoull(argv[1], nullptr, 10) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") {
        vector<tuple<int, int, int>> e;
        switch (seed) {
            case 1: print(7, {{1, 2, 3}, {2, 3, 2}, {4, 3, 9}, {2, 6, 2}, {4, 5, 3}, {6, 5, 2}, {7, 6, 4}}, {2, 4, 7, 5}); break;
            case 2: print(1, {{1, 1, 5}}, {1}); break;
            case 3: print(8, connected(8, 14, 20, false), {5}); break;
            case 4: print(7, connected(7, 15, 9, true), {1, 2, 3, 4, 5, 6, 7}); break;
            case 5: print(6, {{1, 2, 4}, {2, 3, 1}, {3, 4, 7}, {4, 5, 2}, {5, 6, 3}}, {1, 6}); break;
            case 6: print(6, {{1, 5, 2}, {5, 4, 2}, {1, 4, 5}, {2, 4, 4}, {3, 4, 4}, {1, 2, 7}, {2, 3, 7}, {3, 6, 2}, {1, 6, 9}}, {1, 2, 3}); break;
            case 7: print(6, {{1, 5, 1}, {2, 5, 1}, {3, 6, 1}, {4, 6, 1}, {5, 6, 1}, {1, 3, 4}, {2, 4, 4}, {1, 2, 3}, {3, 4, 3}}, {1, 2, 3, 4}); break;
            case 8: print(2, {{1, 2, 9}, {1, 2, 1}, {2, 2, 3}, {2, 1, 5}}, {2, 1}); break;
            case 9:
                for (int i = 1; i < 12; ++i) e.push_back({i, i + 1, 1000000});
                print(12, e, {1, 12, 6});
                break;
            case 10: print(12, connected(12, 30, 50, true), pick(12, 10)); break;
            case 11:
                for (int i = 1; i <= 8; ++i) e.push_back({i, i % 8 + 1, i == 2 ? 100 : i});
                print(8, e, {1, 5, 3});
                break;
            case 12:
                for (int i = 1; i <= 8; ++i)
                    for (int j = i + 1; j <= 8; ++j) e.push_back({i, j, 1});
                print(8, e, pick(8, 4));
                break;
            case 13: print(10, {{1, 8, 1}, {2, 8, 1}, {3, 9, 1}, {4, 9, 1}, {5, 10, 1}, {6, 10, 1}, {7, 8, 1}, {7, 9, 1}, {7, 10, 1}}, {1, 2, 3, 4, 5, 6}); break;
            default: return 3;
        }
        return 0;
    }
    if (mode == "max") {
        const int n = 100, m = 500, k = 10;
        int shape = (int)(seed % 4);
        vector<tuple<int, int, int>> e;
        vector<int> t;
        if (shape == 1) {
            auto id = [](int r, int c) { return r * 10 + c + 1; };
            for (int r = 0; r < 10; ++r)
                for (int c = 0; c < 10; ++c) {
                    if (c + 1 < 10) e.push_back({id(r, c), id(r, c + 1), rnd(1, 1000000)});
                    if (r + 1 < 10) e.push_back({id(r, c), id(r + 1, c), rnd(1, 1000000)});
                }
            while ((int)e.size() < m) e.push_back({rnd(1, n), rnd(1, n), rnd(500000, 1000000)});
            vector<int> border;
            for (int i = 0; i < 10; ++i) border.push_back(id(0, i)), border.push_back(id(9, i));
            for (int i = 1; i < 9; ++i) border.push_back(id(i, 0)), border.push_back(id(i, 9));
            shuffle(border.begin(), border.end(), rng);
            t.assign(border.begin(), border.begin() + k);
        } else if (shape == 3) {
            for (int i = 1; i < n; ++i) e.push_back({i, i + 1, rnd(1, 10)});
            while ((int)e.size() < m) e.push_back({rnd(1, n), rnd(1, n), rnd(900000, 1000000)});
            for (int i = 0; i < k; ++i) t.push_back(1 + i * 11);
        } else {
            e = connected(n, m, shape == 2 ? 1 : 1000000, true);
            if (shape == 2)
                for (auto& [u, v, w] : e) w = 1000000;
            t = pick(n, k);
        }
        shuffle(e.begin(), e.end(), rng);
        print(n, e, t);
        return 0;
    }
    int n = rnd(1, 10), m = rnd(max(1, n - 1), 20), k = rnd(1, min(n, 5));
    print(n, connected(n, m, 20, n == 1 || rng() % 2), pick(n, k));
    return 0;
}
