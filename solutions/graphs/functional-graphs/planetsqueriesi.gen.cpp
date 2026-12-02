// Test generator for CSES 1750 Planets Queries I (1 <= n, q <= 2e5, 1 <= t_i <= n, 0 <= k <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n q", then t_1..t_n, then q lines "x k".
//   small  n <= 8, q <= 8; k up to 20 (readable walks) or, in one test of three, up to 1e9
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = q = 2e5; the shape depends on seed % 4:
//          0 random teleporters, 1 one cycle through all planets, 2 a path of n - 1 planets into a self-loop
//          (the longest tail), 3 every planet points to planet 1 (a star) with k = 1e9 everywhere
// Edge cases:
//   1. n = 1, a self-loop, k = 0 and k = 1e9
//   2. k = 0 on a larger graph (the answer is x itself)
//   3. every planet a self-loop
//   4. one cycle of length 5, k = multiples of 5 (back to the start) and 5m - 1
//   5. a path into a self-loop, k smaller than, equal to and larger than the tail
//   6. the page's worked example (n = 8, tail 1 -> 2 -> 3, cycle 3 -> 4 -> 5 -> 6 -> 7), k = 11 from 8
//   7. k = 2^29, 2^30 - 1 and 1e9 (the highest level is used)
//   8. two planets swapping (cycle of 2) with odd and even k
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<int> &t, const vector<pair<int, long long>> &qs) {
    cout << t.size() << ' ' << qs.size() << '\n';
    for (size_t i = 0; i < t.size(); ++i) cout << t[i] << (i + 1 < t.size() ? ' ' : '\n');
    for (auto [x, k] : qs) cout << x << ' ' << k << '\n';
}

bool edge(int c) {
    const long long K = 1000000000;
    switch (c) {
        case 1: print({1}, {{1, 0}, {1, K}, {1, 1}}); return true;
        case 2: print({2, 3, 1, 3}, {{1, 0}, {4, 0}, {3, 0}}); return true;
        case 3: print({1, 2, 3, 4}, {{1, K}, {2, 7}, {4, 1}}); return true;
        case 4: print({2, 3, 4, 5, 1}, {{1, 5}, {3, 10}, {2, 999999995}, {1, 4}, {5, 999999994}}); return true;
        case 5: print({2, 3, 4, 5, 5}, {{1, 3}, {1, 4}, {1, 5}, {1, K}, {2, 2}}); return true;
        case 6: print({2, 3, 4, 5, 6, 7, 3, 2}, {{8, 11}, {1, 2}, {1, 7}, {8, 0}}); return true;
        case 7: print({2, 3, 1, 1, 4, 5, 6}, {{7, 1 << 29}, {7, (1LL << 30) - 1}, {6, K}, {5, K - 1}}); return true;
        case 8: print({2, 1}, {{1, 1}, {1, 2}, {2, K}, {2, K - 1}}); return true;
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
    vector<pair<int, long long>> qs;
    if (mode == "max") {
        const int N = 200000;
        int shape = seed % 4;
        t.resize(N);
        for (int v = 1; v <= N; ++v) {
            if (shape == 0) t[v - 1] = (int)rnd(1, N);
            else if (shape == 1) t[v - 1] = v % N + 1;
            else if (shape == 2) t[v - 1] = v < N ? v + 1 : N;
            else t[v - 1] = 1;
        }
        for (int i = 0; i < N; ++i) qs.push_back({(int)rnd(1, N), shape == 3 ? 1000000000 : rnd(0, 1000000000)});
    } else {
        int n = (int)rnd(1, 8), q = (int)rnd(1, 8);
        long long K = rnd(0, 2) == 0 ? 1000000000 : 20;
        for (int v = 0; v < n; ++v) t.push_back((int)rnd(1, n));
        for (int i = 0; i < q; ++i) qs.push_back({(int)rnd(1, n), rnd(0, K)});
    }
    print(t, qs);
    return 0;
}
