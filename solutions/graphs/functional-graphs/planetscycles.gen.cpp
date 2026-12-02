// Test generator for CSES 1751 Planets Cycles (1 <= n <= 2e5, 1 <= t_i <= n).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, then t_1..t_n.
//   small  n <= 10, random teleporters (one test of three is a random permutation: only cycles)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 2e5; the shape depends on seed % 4:
//          0 random teleporters, 1 one cycle through all planets, 2 a path into a self-loop (tail n - 1,
//          deep enough to crash a recursive DFS), 3 a path of n / 2 planets into a cycle of n / 2
// Edge cases:
//   1. n = 1 (a self-loop: answer 1)
//   2. every planet a self-loop
//   3. one cycle through all planets (every answer n)
//   4. a path into a self-loop (answers n, n - 1, ..., 1)
//   5. a path into a cycle of 2, entered from the far end
//   6. the page's worked example (tail 0 -> 1 -> 2, cycle 2 -> 3 -> 4 -> 5 -> 6, planet 7 -> 1)
//   7. two separate cycles with trees hanging off both
//   8. the CSES sample (5 planets)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<int> &t) {
    cout << t.size() << '\n';
    for (size_t i = 0; i < t.size(); ++i) cout << t[i] << (i + 1 < t.size() ? ' ' : '\n');
}

bool edge(int c) {
    switch (c) {
        case 1: print({1}); return true;
        case 2: print({1, 2, 3, 4, 5}); return true;
        case 3: print({2, 3, 4, 5, 6, 1}); return true;
        case 4: print({2, 3, 4, 5, 6, 6}); return true;
        case 5: print({2, 3, 4, 5, 6, 5}); return true;
        case 6: print({2, 3, 4, 5, 6, 7, 3, 2}); return true;
        case 7: print({2, 3, 1, 3, 4, 7, 8, 6, 8, 9}); return true;
        case 8: print({2, 4, 3, 1, 4}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<int> t;
    if (mode == "max") {
        const int N = 200000;
        int shape = seed % 4;
        t.resize(N);
        for (int v = 1; v <= N; ++v) {
            if (shape == 0) t[v - 1] = (int)rnd(1, N);
            else if (shape == 1) t[v - 1] = v % N + 1;
            else if (shape == 2) t[v - 1] = v < N ? v + 1 : N;
            else t[v - 1] = v < N ? v + 1 : N / 2 + 1;
        }
    } else {
        int n = (int)rnd(1, 10);
        t.resize(n);
        if (rnd(0, 2) == 0) {
            for (int v = 0; v < n; ++v) t[v] = v + 1;
            for (int v = n - 1; v > 0; --v) swap(t[v], t[rnd(0, v)]);
        } else {
            for (int v = 0; v < n; ++v) t[v] = (int)rnd(1, n);
        }
    }
    print(t);
    return 0;
}
