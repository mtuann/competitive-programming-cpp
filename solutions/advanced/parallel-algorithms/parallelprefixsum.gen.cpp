// Test generator for the Parallel Prefix Sum Benchmark: 1 <= n <= 2e5, |a[i]| <= 1e9.
// Prints n, then a[0..n-1]. Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n <= 12, values in [-9, 9]
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 2e5 (padded to 262144); values by seed: random in [-1e9, 1e9], all 1e9 (sums 2e14), alternating
//          +-1e9
// Edge cases:
//   1. n = 1 (no tree level: only the root reset)
//   2. n = 2
//   3. n = 8, the worked example 3 1 7 0 4 1 6 3
//   4. n = 5 (padded to 8 with zeros)
//   5. n = 9 (padded to 16: one value beyond a power of two)
//   6. n = 16, all zeros
//   7. n = 7, all 1e9 (the sums need long long: 6e9)
//   8. n = 6, all -1e9
//   9. n = 17, alternating 1e9 and -1e9
//  10. n = 1000, all 1e9 (sums up to 9.99e11)
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }
const long long V = 1000000000;

void print(const vector<long long>& a) {
    printf("%d\n", (int)a.size());
    for (size_t i = 0; i < a.size(); ++i) printf("%lld%c", a[i], i + 1 < a.size() ? ' ' : '\n');
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed((unsigned long long)seed);
    vector<long long> a;
    if (mode == "edge") {
        switch (seed) {
            case 1: a = {(long long)rnd(-V, V)}; break;
            case 2: a = {5, -3}; break;
            case 3: a = {3, 1, 7, 0, 4, 1, 6, 3}; break;
            case 4: a = {2, 5, 1, 4, 3}; break;
            case 5: a = {1, 2, 3, 4, 5, 6, 7, 8, 9}; break;
            case 6: a.assign(16, 0); break;
            case 7: a.assign(7, V); break;
            case 8: a.assign(6, -V); break;
            case 9: for (int i = 0; i < 17; ++i) a.push_back(i % 2 ? -V : V); break;
            case 10: a.assign(1000, V); break;
            default: return 3;
        }
    } else if (mode == "max") {
        int n = 200000;
        for (int i = 0; i < n; ++i)
            a.push_back(seed % 3 == 1 ? rnd(-V, V) : seed % 3 == 2 ? V : (i % 2 ? -V : V));
    } else {
        int n = (int)rnd(1, 12);
        for (int i = 0; i < n; ++i) a.push_back(rnd(-9, 9));
    }
    print(a);
    return 0;
}
