// Test generator for the Grover Iteration Planner: 1 <= n <= 20, 0 <= M <= 2^n, -1 <= k <= 1e6.
// Prints "n M k", then the M marked states. Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n <= 6, any M, k = -1 (1 in 3) or 0 <= k <= 12
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 20; by seed: M = 1, k = -1 (k_opt = 804); M random up to 2^20 and k = 1e6;
//          M = 2^20 - 1 (all but one marked, about 1e6 numbers to read) and k = 1e6
// Edge cases:
//   1. n = 1, M = 0, k = -1 (nothing to find: k_opt = 0, p = 0)
//   2. n = 1, M = 1, k = -1 (M = N/2: theta = pi/4, k_opt = 1, p = 1/2; the double floor gives 0)
//   3. n = 1, M = 2, k = 5 (M = N: every state marked, p = 1 for every k)
//   4. n = 2, M = 1, k = -1 (N = 4: one iteration finds it with certainty)
//   5. n = 3, M = 1 (state 5), k = -1 (the page's example: k_opt = 2, p = 121/128)
//   6. n = 3, M = 1 (state 5), k = 3 (overshoot: p = 169/512 = 0.330078125)
//   7. n = 3, M = 1 (state 0), k = 0 (no iteration: p = 1/8)
//   8. n = 4, M = 4, k = -1 (M / N = 1/4: theta = pi/6, k_opt = 1, p = 1)
//   9. n = 4, M = 12, k = -1 (M > N/2: k_opt = 0, iterating would make it worse)
//  10. n = 10, M = 1 (state 1023), k = -1 (k_opt = 25)
//  11. n = 10, M = 3, k = 200 (many turns around the circle)
//  12. n = 12, M = 2048, k = 7 (M = N/2 with k given: p = 1/2 for every k)
//  13. n = 12, M = 1, k = 51 (one past k_opt = 50)
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <numeric>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

vector<long long> pick(int n, long long M) {
    const long long N = 1LL << n;
    vector<long long> all(N);
    iota(all.begin(), all.end(), 0);
    shuffle(all.begin(), all.end(), rng);
    all.resize(M);
    return all;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed((unsigned long long)seed);
    int n = 1;
    long long k = -1;
    vector<long long> m;
    if (mode == "edge") {
        switch (seed) {
            case 1: n = 1, k = -1; break;
            case 2: n = 1, k = -1, m = {1}; break;
            case 3: n = 1, k = 5, m = {1, 0}; break;
            case 4: n = 2, k = -1, m = {2}; break;
            case 5: n = 3, k = -1, m = {5}; break;
            case 6: n = 3, k = 3, m = {5}; break;
            case 7: n = 3, k = 0, m = {0}; break;
            case 8: n = 4, k = -1, m = pick(4, 4); break;
            case 9: n = 4, k = -1, m = pick(4, 12); break;
            case 10: n = 10, k = -1, m = {1023}; break;
            case 11: n = 10, k = 200, m = pick(10, 3); break;
            case 12: n = 12, k = 7, m = pick(12, 2048); break;
            case 13: n = 12, k = 51, m = pick(12, 1); break;
            default: return 3;
        }
    } else if (mode == "max") {
        n = 20;
        if (seed % 3 == 1) k = -1, m = pick(n, 1);
        else if (seed % 3 == 2) k = 1000000, m = pick(n, rnd(0, 1LL << n));
        else k = 1000000, m = pick(n, (1LL << n) - 1);
    } else {
        n = (int)rnd(1, 6);
        m = pick(n, rnd(0, 1LL << n));
        k = rnd(0, 2) == 0 ? -1 : rnd(0, 12);
    }
    printf("%d %zu %lld\n", n, m.size(), k);
    for (size_t i = 0; i < m.size(); ++i) printf("%lld%c", m[i], i + 1 < m.size() ? ' ' : '\n');
    if (m.empty()) printf("\n");
    return 0;
}
