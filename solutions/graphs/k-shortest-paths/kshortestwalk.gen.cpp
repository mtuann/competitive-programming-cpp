// Test generator for Library Checker K-Shortest Walk: "N M s t K" then M edges "u v c", vertices 0..N-1,
// 1 <= N, M <= 3 * 10^5, 1 <= K <= 3 * 10^5, 0 <= c <= 10^7 (loops and parallel edges allowed).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  N 1..6, M 1..10, K 1..12, c 0..9 (odd seeds: c 0..2, many ties and zero-weight cycles)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = M = 3 * 10^5 (or N = 550 for the dense shape), K = 3 * 10^5, by seed % 4:
//          0 random graph with a planted s-t path, c up to 10^7;
//          1 one cycle through every vertex, c = 10^7, t just before s (the judge's loop test: the K-th walk winds
//            K - 1 times, length 899999999990000000, near the top of long long);
//          2 a path s -> ... -> t with random back edges (long heap chains along the tree);
//          3 dense: N = 550, M = 3 * 10^5 random edges, c in {0, 1} (huge ties, zero-weight cycles).
// Edge cases:
//   1. the statement sample (2 2 3 -1 -1)
//   2. N = 1, a zero-weight self-loop, s = t: every walk has length 0 (infinitely many)
//   3. N = 1, a self-loop of weight 3, s = t: 0 3 6 9 (the empty walk counts)
//   4. t unreachable from s: all -1
//   5. three parallel edges s -> t of weight 5, K = 4: 5 5 5 -1 (the tree edge is one edge id, not one head)
//   6. s -> t and t -> s, weight 1: 1 3 5 7 9 (sidetracks leaving t)
//   7. a zero-weight cycle before t: 4 4 4 4 (ties without end)
//   8. a vertex that cannot reach t, with a loop: 2 then -1 (edges into dead ends are not sidetracks)
//   9. s = t on a 3-cycle with weights 1 2 3: 0 6 12 18
//  10. two vertices, c = 10^7 both ways, K = 3 * 10^5: (2j + 1) * 10^7
//  11. the page's worked example (0-based): 5 6 6 7 8 8 9 9 9 10
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <numeric>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + static_cast<long long>(rng() % static_cast<unsigned long long>(hi - lo + 1)); }

struct Ed {
    int u, v;
    long long c;
};

void print(int n, int s, int t, int k, const vector<Ed> &es) {
    printf("%d %d %d %d %d\n", n, static_cast<int>(es.size()), s, t, k);
    for (auto &e : es) printf("%d %d %lld\n", e.u, e.v, e.c);
}

int main(int argc, char **argv) {
    unsigned long long seed = argc > 1 ? strtoull(argv[1], nullptr, 10) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") {
        switch (seed) {
            case 1: print(4, 0, 3, 5, {{0, 1, 1}, {1, 2, 1}, {2, 3, 1}, {0, 2, 1}, {1, 3, 1}}); break;
            case 2: print(1, 0, 0, 5, {{0, 0, 0}}); break;
            case 3: print(1, 0, 0, 4, {{0, 0, 3}}); break;
            case 4: print(3, 0, 2, 3, {{1, 0, 4}, {0, 1, 2}}); break;
            case 5: print(2, 0, 1, 4, {{0, 1, 5}, {0, 1, 5}, {0, 1, 5}}); break;
            case 6: print(2, 0, 1, 5, {{0, 1, 1}, {1, 0, 1}}); break;
            case 7: print(3, 0, 2, 4, {{0, 1, 0}, {1, 0, 0}, {1, 2, 4}}); break;
            case 8: print(4, 0, 3, 3, {{0, 1, 1}, {1, 3, 1}, {0, 2, 1}, {2, 2, 1}}); break;
            case 9: print(3, 0, 0, 4, {{0, 1, 1}, {1, 2, 2}, {2, 0, 3}}); break;
            case 10: print(2, 0, 1, 300000, {{0, 1, 10000000}, {1, 0, 10000000}}); break;
            case 11:
                print(5, 0, 4, 10, {{0, 1, 1}, {0, 2, 3}, {1, 2, 1}, {1, 3, 3}, {2, 3, 1}, {2, 4, 5}, {3, 4, 2}, {3, 1, 1}});
                break;
            default: return 3;
        }
        return 0;
    }
    if (mode == "max") {
        const int N = 300000, K = 300000;
        const long long C = 10000000;
        vector<int> p(N);
        iota(p.begin(), p.end(), 0);
        shuffle(p.begin(), p.end(), rng);
        vector<Ed> es;
        int shape = static_cast<int>(seed % 4);
        if (shape == 0) {
            int len = static_cast<int>(rnd(2, 1000));
            for (int i = 0; i + 1 < len; ++i) es.push_back({p[i], p[i + 1], rnd(0, C)});
            while (static_cast<int>(es.size()) < N) es.push_back({p[rnd(0, N - 1)], p[rnd(0, N - 1)], rnd(0, C)});
            shuffle(es.begin(), es.end(), rng);
            print(N, p[0], p[len - 1], K, es);
        } else if (shape == 1) {
            for (int i = 0; i < N; ++i) es.push_back({p[i], p[(i + 1) % N], C});
            print(N, p[0], p[N - 1], K, es);
        } else if (shape == 2) {
            for (int i = 0; i + 1 < N / 2; ++i) es.push_back({p[i], p[i + 1], rnd(0, 100)});
            while (static_cast<int>(es.size()) < N) {
                int a = static_cast<int>(rnd(1, N / 2 - 1));
                int b = static_cast<int>(rnd(0, a - 1));
                es.push_back({p[a], p[b], rnd(0, C)});
            }
            shuffle(es.begin(), es.end(), rng);
            print(N, p[0], p[N / 2 - 1], K, es);
        } else {
            int n = 550;
            for (int i = 0; i < N; ++i) es.push_back({static_cast<int>(rnd(0, n - 1)), static_cast<int>(rnd(0, n - 1)), rnd(0, 1)});
            print(n, static_cast<int>(rnd(0, n - 1)), static_cast<int>(rnd(0, n - 1)), K, es);
        }
        return 0;
    }
    int n = static_cast<int>(rnd(1, 6));
    int m = static_cast<int>(rnd(1, 10));
    long long cmax = seed % 2 ? 2 : 9;
    vector<Ed> es;
    for (int i = 0; i < m; ++i) es.push_back({static_cast<int>(rnd(0, n - 1)), static_cast<int>(rnd(0, n - 1)), rnd(0, cmax)});
    print(n, static_cast<int>(rnd(0, n - 1)), static_cast<int>(rnd(0, n - 1)), static_cast<int>(rnd(1, 12)), es);
}
