// Test generator for VNOJ MCQUERY (MinCut Query): T <= 20 tests, n <= 150, m <= 3000, q <= 30,
// edge weights <= 10^6, multiple edges allowed.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  1 to 3 tests, n <= 7, m <= 10, weights 0..6 (many equal cuts), queries -1..20
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    T = 20, n = 150, m = 3000, q = 30; by seed % 3: random weights up to 10^6, a dense
//          random graph plus a spanning path (connected), or two dense halves joined by one
//          light edge (cut values far apart)
// Edge cases:
//   1. the statement sample: n = 5, m = 0, x = 0 (answer 10)
//   2. n = 1 (no pairs), n = 2 with no edge
//   3. self-loops only (they never cross a cut)
//   4. multiple edges between the same pair (weights add up)
//   5. two components (pairs across them have minCut 0)
//   6. weights 10^6 on a dense small graph, x up to 10^18 (sums beyond 2^31)
//   7. a path and a star, x below, at and above every cut value
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

struct E { int u, v; long long c; };
string out;

void add_test(int n, const vector<E> &es, const vector<long long> &xs) {
    out += to_string(n) + " " + to_string(es.size()) + "\n";
    for (auto &e : es) out += to_string(e.u) + " " + to_string(e.v) + " " + to_string(e.c) + "\n";
    out += to_string(xs.size()) + "\n";
    for (long long x : xs) out += to_string(x) + "\n";
}

void finish(int tests) {
    printf("%d\n%s", tests, out.c_str());
}

bool edge(int c) {
    switch (c) {
        case 1: add_test(5, {}, {0}); finish(1); break;
        case 2: add_test(1, {}, {0, 5}); add_test(2, {}, {-1, 0}); finish(2); break;
        case 3: add_test(3, {{1, 1, 5}, {2, 2, 7}, {1, 2, 3}}, {0, 2, 3, 4}); finish(1); break;
        case 4: add_test(3, {{1, 2, 2}, {2, 1, 3}, {1, 2, 4}, {2, 3, 1}, {3, 2, 1}}, {0, 1, 2, 8, 9, 10}); finish(1); break;
        case 5: add_test(6, {{1, 2, 4}, {2, 3, 4}, {4, 5, 1}, {5, 6, 2}, {6, 4, 3}}, {-1, 0, 3, 4, 8, 100}); finish(1); break;
        case 6: {
            vector<E> es;
            for (int u = 1; u <= 6; ++u)
                for (int v = u + 1; v <= 6; ++v)
                    for (int k = 0; k < 3; ++k) es.push_back({u, v, 1000000});
            add_test(6, es, {0, 14999999, 15000000, 1000000000000000000LL});
            finish(1);
            break;
        }
        case 7:
            add_test(5, {{1, 2, 3}, {2, 3, 1}, {3, 4, 5}, {4, 5, 2}}, {0, 1, 2, 3, 4, 5, 6});
            add_test(5, {{1, 2, 3}, {1, 3, 1}, {1, 4, 5}, {1, 5, 2}}, {0, 1, 2, 3, 4, 5, 6});
            finish(2);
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
    if (mode == "max") {
        int tests = 20, n = 150, m = 3000, kind = seed % 3;
        for (int t = 0; t < tests; ++t) {
            vector<E> es;
            if (kind == 1)
                for (int v = 2; v <= n; ++v) es.push_back({v - 1, v, rnd(1, 1000000)});
            while ((int)es.size() < m) {
                int u, v;
                if (kind == 2) {
                    int side = (int)rnd(0, 1);
                    u = (int)rnd(1, n / 2) + side * (n / 2), v = (int)rnd(1, n / 2) + side * (n / 2);
                    if ((int)es.size() == m - 1) u = 1, v = n, side = 0;
                } else {
                    u = (int)rnd(1, n), v = (int)rnd(1, n);
                }
                es.push_back({u, v, (kind == 2 && (int)es.size() == m - 1) ? 1 : rnd(0, 1000000)});
            }
            vector<long long> xs;
            for (int i = 0; i < 30; ++i) xs.push_back(rnd(0, 60000000));
            add_test(n, es, xs);
        }
        finish(tests);
        return 0;
    }
    int tests = (int)rnd(1, 3);
    for (int t = 0; t < tests; ++t) {
        int n = (int)rnd(1, 7), m = (int)rnd(0, 10);
        vector<E> es;
        for (int i = 0; i < m; ++i) es.push_back({(int)rnd(1, n), (int)rnd(1, n), rnd(0, 6)});
        vector<long long> xs;
        int q = (int)rnd(1, 5);
        for (int i = 0; i < q; ++i) xs.push_back(rnd(-1, 20));
        add_test(n, es, xs);
    }
    finish(tests);
    return 0;
}
