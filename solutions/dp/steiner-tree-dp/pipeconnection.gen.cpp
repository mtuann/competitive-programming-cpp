// Test generator for Luogu P3264: 1 <= n <= 1000, 0 <= m <= 3000, 1 <= c_i <= p <= 10, 0 <= w <= 2e4. Every test
// is feasible (the stations of one frequency lie in one component); an important station may repeat.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n <= 8, m <= 14, p <= 6, weights 0..9 (zero edges and ties)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one (m <= 18 for the brute force)
//   max    n = 1000, m = 3000, p = 10, connected; shape by seed % 4: 0 frequencies in 1..3, random weights 0..2e4;
//          1 five frequencies of two stations; 2 one frequency for all ten stations (the plain Steiner tree, the
//          full 3^10 n); 3 ten different frequencies (answer 0, the DP still runs in full)
// Edge cases:
//   1. the official sample (4)
//   2. n = 1, m = 0, p = 1: 0
//   3. one frequency only: the plain Steiner tree
//   4. every important station has its own frequency: 0
//   5. two frequencies far apart: two separate trees (the single tree over all four stations costs more)
//   6. two frequencies whose trees share an expensive edge: one common tree (14) beats two trees (24)
//   7. all weights 0: 0
//   8. a disconnected graph, each frequency inside one component
//   9. one station listed with two frequencies: it ties the two groups together
//  10. p = 10 on 10 stations, frequencies 1..4
//  11. a frequency whose stations are the same vertex twice: 0 for that group
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <numeric>
#include <random>
#include <string>
#include <tuple>
#include <utility>
#include <vector>
using namespace std;

mt19937_64 rng;
int rnd(int lo, int hi) { return lo + (int)(rng() % (unsigned long long)(hi - lo + 1)); }

using E = tuple<int, int, int>;
void print(int n, const vector<E>& e, const vector<pair<int, int>>& st) {  // st = (frequency, station)
    printf("%d %d %d\n", n, (int)e.size(), (int)st.size());
    for (auto [u, v, w] : e) printf("%d %d %d\n", u, v, w);
    for (auto [c, d] : st) printf("%d %d\n", c, d);
}
vector<E> connected(int n, int m, int W) {
    vector<E> e;
    vector<int> p(n);
    iota(p.begin(), p.end(), 1);
    shuffle(p.begin(), p.end(), rng);
    for (int i = 1; i < n; ++i) e.push_back({p[i], p[rnd(0, i - 1)], rnd(0, W)});
    while ((int)e.size() < m) {
        int u = rnd(1, n), v = rnd(1, n);
        if (u != v) e.push_back({u, v, rnd(0, W)});
    }
    shuffle(e.begin(), e.end(), rng);
    return e;
}
vector<int> distinct(int n, int k) {
    vector<int> p(n);
    iota(p.begin(), p.end(), 1);
    shuffle(p.begin(), p.end(), rng);
    p.resize(k);
    return p;
}

int main(int argc, char** argv) {
    unsigned long long seed = argc > 1 ? strtoull(argv[1], nullptr, 10) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") {
        switch (seed) {
            case 1: print(5, {{1, 2, 3}, {1, 3, 2}, {1, 5, 1}, {2, 4, 2}, {2, 5, 1}, {3, 4, 3}, {3, 5, 1}, {4, 5, 1}}, {{1, 1}, {1, 2}, {2, 3}, {2, 4}}); break;
            case 2: print(1, {}, {{1, 1}}); break;
            case 3: print(6, {{1, 5, 2}, {5, 4, 2}, {1, 4, 5}, {2, 4, 4}, {3, 4, 4}, {1, 2, 7}, {2, 3, 7}, {3, 6, 2}, {1, 6, 9}}, {{1, 1}, {1, 2}, {1, 3}}); break;
            case 4: print(6, connected(6, 10, 20), {{1, 1}, {2, 2}, {3, 3}, {4, 4}}); break;
            case 5: print(8, {{1, 2, 1}, {2, 3, 1}, {5, 6, 1}, {6, 7, 1}, {3, 5, 100}, {4, 8, 1}, {4, 3, 50}}, {{1, 1}, {1, 3}, {2, 5}, {2, 7}}); break;
            case 6: print(6, {{1, 5, 1}, {3, 5, 1}, {2, 6, 1}, {4, 6, 1}, {5, 6, 10}}, {{1, 1}, {1, 2}, {2, 3}, {2, 4}}); break;
            case 7: print(6, connected(6, 9, 0), {{1, 1}, {1, 4}, {2, 2}, {2, 6}, {2, 5}}); break;
            case 8: print(8, {{1, 2, 4}, {2, 3, 1}, {1, 3, 2}, {5, 6, 3}, {6, 7, 3}, {5, 7, 1}, {7, 8, 2}}, {{1, 1}, {1, 2}, {2, 5}, {2, 8}, {3, 4}}); break;
            case 9: print(5, {{1, 2, 3}, {2, 3, 3}, {3, 4, 3}, {4, 5, 3}, {1, 5, 1}}, {{1, 1}, {1, 3}, {2, 3}, {2, 5}}); break;
            case 10: {
                vector<pair<int, int>> st;
                for (int i = 1; i <= 10; ++i) st.push_back({rnd(1, 4), i});
                print(10, connected(10, 18, 30), st);
                break;
            }
            case 11: print(4, {{1, 2, 5}, {2, 3, 5}, {3, 4, 5}}, {{1, 2}, {1, 2}, {2, 1}, {2, 4}}); break;
            default: return 3;
        }
        return 0;
    }
    if (mode == "max") {
        const int n = 1000, m = 3000, p = 10;
        int shape = (int)(seed % 4);
        vector<int> d = distinct(n, p);
        vector<pair<int, int>> st;
        for (int i = 0; i < p; ++i) {
            int c = shape == 0 ? rnd(1, 3) : shape == 1 ? i / 2 + 1 : shape == 2 ? 1 : i + 1;
            st.push_back({c, d[i]});
        }
        print(n, connected(n, m, 20000), st);
        return 0;
    }
    int n = rnd(1, 8), m = n == 1 ? 0 : rnd(n - 1, 14), p = rnd(1, 6);
    auto e = connected(n, m, 9);
    vector<pair<int, int>> st;
    for (int i = 0; i < p; ++i) st.push_back({rnd(1, p), rnd(1, n)});
    print(n, e, st);
    return 0;
}
