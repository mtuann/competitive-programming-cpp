// Test generator for Going in Cycle!! (UVa 11090): N cases, each "n m" and m directed edges "a b c" with
// 1 <= a, b <= n <= 50 and 1 <= c <= 1e7 (the statement says the three numbers are positive).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  1..3 cases, n <= 6, m <= 10, self-loops and parallel edges allowed; weights 1..10, or up to 1e7 in a
//          third of the cases (the brute force enumerates every simple cycle)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    10 cases with n = 50, m = 2500; shape by seed % 3: 0 random weights 1..1e7; 1 edges only from a smaller
//          to a larger vertex (no cycle at all, every d[k] row still filled up to k = 49); 2 a ring 1 -> 2 -> ... -> 50 -> 1 of
//          weight 1e7 with one edge 1e7 - 1, every other edge 1e7 (answer 9999999.98)
// Edge cases:
//   1. the sample (No cycle found. / 2.50)
//   2. vertex 1 alone, the cycle 2 -> 3 -> 2 (1.50): a table started only at vertex 1 says "No cycle found."
//   3. a 2-cycle of total 6 (mean 3) and a 3-cycle of total 7 (mean 2.33): the smallest total is not the smallest mean
//   4. parallel edges 1 -> 2 (5 and 1), 2 -> 1 (2), self-loop 2 -> 2 (3): 1.50
//   5. n = 50: the ring of 1e7 with one edge 9999999 (9999999.98), the largest weights
//   6. n = 16, all 120 edges i -> j with i < j, weight 1e7: No cycle found. (kept small for the brute force; the
//      max shape 1 is the same at n = 50)
//   7. the page's worked example with every weight + 1: cycles 3, 5/2, 8/3 -> 2.50
//   8. n = 6: the ring 2, 2, 2, 2, 2, 1 (11/6) and the chords 1 -> 3, 3 -> 1 (2 each): the 5-cycle
//      1 -> 3 -> 4 -> 5 -> 6 -> 1 (9/5 = 1.80) beats the ring (1.83) and the 2-cycle 1 <-> 3 (2.00)
//   9. three cases: a self-loop (4.00), n = 3 with no edge (No cycle found.), a 2-cycle of 1s (1.00)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <tuple>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }
using T = tuple<int, int, long long>;
struct Case {
    int n;
    vector<T> e;
};

void print(const vector<Case> &cs) {
    cout << cs.size() << '\n';
    for (const Case &c : cs) {
        cout << c.n << ' ' << c.e.size() << '\n';
        for (auto [a, b, w] : c.e) cout << a << ' ' << b << ' ' << w << '\n';
    }
}

const long long W = 10000000;

Case ring(int n) {
    Case c{n, {}};
    for (int v = 1; v <= n; ++v) c.e.push_back({v, v % n + 1, W});
    get<2>(c.e.back()) = W - 1;
    return c;
}

bool edge(int k) {
    switch (k) {
        case 1: print({{2, {{1, 2, 1}}}, {2, {{1, 2, 2}, {2, 1, 3}}}}); return true;
        case 2: print({{3, {{2, 3, 1}, {3, 2, 2}}}}); return true;
        case 3: print({{5, {{1, 2, 3}, {2, 1, 3}, {3, 4, 2}, {4, 5, 2}, {5, 3, 3}}}}); return true;
        case 4: print({{2, {{1, 2, 5}, {1, 2, 1}, {2, 1, 2}, {2, 2, 3}}}}); return true;
        case 5: print({ring(50)}); return true;
        case 6: {
            Case c{16, {}};
            for (int i = 1; i <= 16; ++i)
                for (int j = i + 1; j <= 16; ++j) c.e.push_back({i, j, W});
            print({c});
            return true;
        }
        case 7: print({{4, {{1, 2, 2}, {2, 3, 5}, {3, 1, 2}, {2, 4, 3}, {4, 2, 2}, {3, 4, 1}}}}); return true;
        case 8: print({{6, {{1, 2, 2}, {2, 3, 2}, {3, 4, 2}, {4, 5, 2}, {5, 6, 2}, {6, 1, 1}, {1, 3, 2}, {3, 1, 2}}}}); return true;
        case 9: print({{1, {{1, 1, 4}}}, {3, {}}, {2, {{1, 2, 1}, {2, 1, 1}}}}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    unsigned long long seed = argc > 1 ? strtoull(argv[1], nullptr, 10) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<Case> cs;
    if (mode == "max") {
        int shape = seed % 3;
        for (int t = 0; t < 10; ++t) {
            int n = 50, m = 2500;
            Case c{n, {}};
            if (shape == 2) c = ring(n);
            while ((int)c.e.size() < m) {
                int a = rnd(1, n), b = rnd(1, n);
                if (shape == 1) {
                    if (a == b) continue;
                    if (a > b) swap(a, b);
                    c.e.push_back({a, b, rnd(1, W)});
                } else if (shape == 2) {
                    c.e.push_back({a, b, W});
                } else {
                    c.e.push_back({a, b, rnd(1, W)});
                }
            }
            cs.push_back(c);
        }
    } else {
        int t = rnd(1, 3);
        for (int i = 0; i < t; ++i) {
            int n = rnd(1, 6), m = rnd(0, 10);
            long long hi = rnd(0, 2) == 0 ? W : 10;
            Case c{n, {}};
            for (int j = 0; j < m; ++j) c.e.push_back({(int)rnd(1, n), (int)rnd(1, n), rnd(1, hi)});
            cs.push_back(c);
        }
    }
    print(cs);
    return 0;
}
