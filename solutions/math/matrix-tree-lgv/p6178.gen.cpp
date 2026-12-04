// Generator for Luogu P6178: ./gen <seed> [small|edge|max]
#include <cstdio>
#include <cstdlib>
#include <algorithm>
#include <cstring>
#include <random>
#include <string>
#include <vector>

using namespace std;

struct Edge {
    int u, v;
    long long w;
};

static const vector<string> edge_cases = {
    "5 8 0\n2 3 1\n1 2 3\n4 5 1\n4 2 2\n3 5 2\n3 4 3\n3 4 1\n3 3 5\n",        // 1: sample 1 (144)
    "5 9 1\n1 2 3\n3 2 1\n1 3 1\n2 4 2\n3 5 1\n4 3 4\n3 5 1\n5 4 1\n4 4 6\n",  // 2: sample 2 (72)
    "1 0 0\n",                                                                  // 3: one vertex, empty tree: 1
    "1 2 1\n1 1 5\n1 1 7\n",                                                    // 4: one vertex with self-loops only: 1
    "3 1 0\n1 2 4\n",                                                           // 5: disconnected: 0
    "3 2 1\n2 1 5\n3 1 5\n",                                                    // 6: directed, every edge into the root: 0
    "3 2 1\n1 2 5\n2 3 7\n",                                                    // 7: a directed path: 35
    "3 2 1\n3 2 5\n2 3 7\n",                                                    // 8: nothing leaves the root: 0
    "2 3 0\n1 2 1000000000\n2 1 1000000000\n1 2 1000000000\n",                 // 9: parallel edges, w at the limit
    "4 6 0\n1 2 1\n1 3 1\n1 4 1\n2 3 1\n2 4 1\n3 4 1\n",                        // 10: K4, Cayley 16
    "4 6 1\n1 2 1\n2 3 1\n3 1 1\n1 4 1\n4 3 1\n2 4 1\n",                        // 11: directed with a cycle through the root
    "2 2 0\n1 2 500000004\n1 2 500000004\n",                                    // 12: weights summing to 1e9+8 = 1 (mod p)
    "6 7 1\n1 2 2\n2 3 3\n3 1 4\n1 4 5\n4 5 6\n5 6 7\n6 4 8\n",                 // 13: two directed cycles joined at the root
    "3 3 0\n1 2 500000003\n2 3 500000004\n3 1 1\n",                             // 14: degree of 2 is p = 0 (mod p): elimination needs a row swap
};

int main(int argc, char **argv) {
    unsigned seed = argc > 1 ? static_cast<unsigned>(atoi(argv[1])) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    mt19937_64 rng(seed * 2654435761ULL + 17);
    auto rnd = [&](long long lo, long long hi) { return lo + static_cast<long long>(rng() % static_cast<unsigned long long>(hi - lo + 1)); };
    if (mode == "edge") {
        if (seed < 1 || seed > edge_cases.size()) return 3;
        fputs(edge_cases[seed - 1].c_str(), stdout);
        return 0;
    }
    int n, m, t = static_cast<int>(rnd(0, 1));
    vector<Edge> es;
    if (mode == "max") {
        n = 300;
        m = 100000;
        int shape = static_cast<int>(seed % 3);
        for (int i = 0; i < m; ++i) {
            int u, v;
            if (shape == 0) u = static_cast<int>(rnd(1, n)), v = static_cast<int>(rnd(1, n));  // dense random
            else if (shape == 1) u = static_cast<int>(rnd(1, n)), v = u % n + 1;                // a heavy cycle
            else u = static_cast<int>(rnd(1, n)), v = static_cast<int>(rnd(max(1, u - 3), min(n, u + 3)));  // a band
            es.push_back({u, v, rnd(1, 1000000000LL)});
        }
    } else {
        n = static_cast<int>(rnd(1, 6));
        m = static_cast<int>(rnd(0, 12));
        int wmax = rnd(0, 2) == 0 ? 1000000000 : 3;
        for (int i = 0; i < m; ++i) es.push_back({static_cast<int>(rnd(1, n)), static_cast<int>(rnd(1, n)), rnd(1, wmax)});
    }
    printf("%d %d %d\n", n, m, t);
    for (auto &e : es) printf("%d %d %lld\n", e.u, e.v, e.w);
    return 0;
}
