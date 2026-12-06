// Generator for Hamiltonian Flights: ./gen <seed> [small|edge|max]
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <random>
#include <utility>
#include <vector>

using namespace std;
using Edges = vector<pair<int, int>>;

void print(int n, const Edges &e) {
    printf("%d %zu\n", n, e.size());
    for (auto [a, b] : e) printf("%d %d\n", a, b);
}

Edges complete(int n, int copies) {
    Edges e;
    for (int a = 1; a <= n; ++a)
        for (int b = 1; b <= n; ++b)
            if (a != b)
                for (int c = 0; c < copies; ++c) e.push_back({a, b});
    return e;
}

int main(int argc, char **argv) {
    unsigned long long seed = argc > 1 ? strtoull(argv[1], nullptr, 10) : 1;
    const char *mode = argc > 2 ? argv[2] : "small";
    mt19937_64 rng(seed);

    if (!strcmp(mode, "edge")) {
        switch (seed) {
            case 1: print(2, {{1, 2}}); break;                                        // 1: the direct flight
            case 2: print(2, {{2, 1}}); break;                                        // 0: wrong direction
            case 3: print(4, {{1, 2}, {1, 3}, {2, 3}, {3, 2}, {2, 4}, {3, 4}}); break; // CSES sample: 2
            case 4: print(4, {{1, 2}, {1, 2}, {1, 3}, {2, 3}, {3, 2}, {2, 4}, {3, 4}, {1, 4}, {4, 3}}); break;  // page: 3
            case 5: print(8, complete(8, 1)); break;                                  // every order: 6! = 720
            case 6: { Edges e = complete(5, 1); for (auto x : complete(5, 1)) e.push_back(x); print(5, e); break; }  // 3! * 2^4 = 96
            case 7: print(4, {{4, 1}, {4, 2}, {4, 3}, {1, 2}, {2, 3}}); break;        // nothing enters city 4: 0
            case 8: print(3, {{1, 1}, {2, 2}, {1, 2}, {2, 3}, {3, 3}}); break;        // self-loops never help: 1
            case 9: { Edges e; for (int v = 1; v < 8; ++v) e.push_back({v, v + 1}); print(8, e); break; }  // one chain: 1
            case 10: print(3, {{1, 2}, {1, 2}, {1, 2}, {1, 2}, {2, 3}, {2, 3}, {2, 3}, {2, 3}, {1, 3}}); break;  // 4 * 4 = 16
            case 11: print(4, {{1, 4}, {4, 2}, {4, 3}, {2, 3}, {3, 2}}); break;       // reaches all, but ends away from 4: 0
            default: return 3;
        }
        return 0;
    }

    int n;
    Edges e;
    if (!strcmp(mode, "max")) {
        n = 20;
        int shape = seed % 3;
        if (shape == 0) {  // complete graph + 20 extra copies: the largest answer, every state reachable
            e = complete(n, 1);
            while ((int)e.size() < n * n) { int a = 1 + rng() % n, b = 1 + rng() % n; if (a != b) e.push_back({a, b}); }
        } else if (shape == 1) {  // n^2 random flights (self-loops and repeats allowed)
            for (int i = 0; i < n * n; ++i) e.push_back({1 + (int)(rng() % n), 1 + (int)(rng() % n)});
        } else {  // dense but city n is entered only from city n - 1
            for (int a = 1; a < n; ++a)
                for (int b = 1; b < n; ++b)
                    if (a != b) e.push_back({a, b});
            e.push_back({n - 1, n});
        }
    } else {
        n = 2 + rng() % 7;  // 2..8
        int m = 1 + rng() % (n * n);
        for (int i = 0; i < m; ++i) e.push_back({1 + (int)(rng() % n), 1 + (int)(rng() % n)});
    }
    shuffle(e.begin(), e.end(), rng);
    print(n, e);
    return 0;
}
