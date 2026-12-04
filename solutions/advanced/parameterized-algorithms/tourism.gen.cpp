// Test generator for Codeforces 1310D Tourism: 2 <= n <= 80, 2 <= k <= 10 (k even), costs 0..1e8, c[i][i] = 0.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n <= 5, k in {2, 4, 6}, costs 0..9 (many ties and zero-cost routes); the brute force enumerates walks
//   edge   edge case number <seed> from the list below; exit code 3 after the last one (n^(k-1) stays small)
//   max    n = 80, k = 10; shape by seed % 3: 0 random costs 0..1e8; 1 every cost 1e8 except cheap odd cycles
//          (triangles of cost 0 that a valid journey must not use); 2 all costs equal (1e8)
// Edge cases:
//   1. the first official sample (answer 2)
//   2. the second official sample (answer 3)
//   3. n = 2, k = 2: the only journey 1 -> 2 -> 1
//   4. n = 2, k = 10: back and forth five times (a bipartite walk repeating one route pair)
//   5. n = 3, k = 4, a zero-cost triangle 1 -> 2 -> 3 -> 1 and every other cost 100: the triangle is odd
//   6. n = 4, k = 6, all costs 0: answer 0
//   7. n = 3, k = 6, costs 1e8 everywhere: answer 6e8 (fits in 32 bits, the sum of 10 such routes does too)
//   8. n = 5, k = 4, asymmetric costs: cheap one way, expensive back
//   9. n = 4, k = 4, a cheap 4-cycle 1 -> 2 -> 3 -> 4 -> 1 (even cycle: allowed)
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(int n, int k, vector<vector<long long>> c) {
    printf("%d %d\n", n, k);
    for (int i = 1; i <= n; ++i)
        for (int j = 1; j <= n; ++j) printf("%lld%c", i == j ? 0 : c[i][j], j == n ? '\n' : ' ');
}
vector<vector<long long>> filled(int n, long long x) { return vector<vector<long long>>(n + 1, vector<long long>(n + 1, x)); }

int main(int argc, char** argv) {
    unsigned long long seed = argc > 1 ? strtoull(argv[1], nullptr, 10) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") {
        vector<vector<long long>> c;
        switch (seed) {
            case 1: c = {{}, {0, 0, 1, 2, 2, 0}, {0, 0, 0, 1, 1, 2}, {0, 0, 1, 0, 0, 0}, {0, 2, 1, 1, 0, 0}, {0, 2, 0, 1, 2, 0}};
                print(5, 8, c); break;
            case 2: c = {{}, {0, 0, 1, 1}, {0, 2, 0, 1}, {0, 2, 2, 0}}; print(3, 2, c); break;
            case 3: c = filled(2, 0), c[1][2] = 5, c[2][1] = 7, print(2, 2, c); break;
            case 4: c = filled(2, 0), c[1][2] = 100000000, c[2][1] = 3, print(2, 10, c); break;
            case 5: c = filled(3, 100), c[1][2] = c[2][3] = c[3][1] = 0, print(3, 4, c); break;
            case 6: print(4, 6, filled(4, 0)); break;
            case 7: print(3, 6, filled(3, 100000000)); break;
            case 8:
                c = filled(5, 0);
                for (int i = 1; i <= 5; ++i)
                    for (int j = 1; j <= 5; ++j) c[i][j] = i < j ? 1 : 50;
                print(5, 4, c);
                break;
            case 9: c = filled(4, 1000), c[1][2] = c[2][3] = c[3][4] = c[4][1] = 1, print(4, 4, c); break;
            default: return 3;
        }
        return 0;
    }
    if (mode == "max") {
        const int n = 80, k = 10;
        auto c = filled(n, 0);
        int shape = (int)(seed % 3);
        for (int i = 1; i <= n; ++i)
            for (int j = 1; j <= n; ++j)
                c[i][j] = shape == 0 ? rnd(0, 100000000) : 100000000;
        if (shape == 1)
            for (int t = 0; t < 30; ++t) {  // zero-cost directed triangles, many through city 1
                int a = t % 3 == 0 ? 1 : (int)rnd(2, n), b = (int)rnd(2, n), d = (int)rnd(2, n);
                if (a == b || b == d || a == d) continue;
                c[a][b] = c[b][d] = c[d][a] = 0;
            }
        print(n, k, c);
        return 0;
    }
    int n = (int)rnd(2, 5), k = 2 * (int)rnd(1, 3);
    auto c = filled(n, 0);
    for (int i = 1; i <= n; ++i)
        for (int j = 1; j <= n; ++j) c[i][j] = rnd(0, 9);
    print(n, k, c);
    return 0;
}
