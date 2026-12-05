// Test generator for the repo's Ski Rental benchmark: "B q", then q horizons d (repo limits: 1 <= B <= 1e9,
// 1 <= q <= 1e5, 0 <= d <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  B <= 12, q <= 8, d <= 30
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    B up to 1e9, q = 1e5, d up to 1e9 (2B - 1 fits in int, but the product 2 * B does not)
// Edge cases:
//   1. the sample: B = 5, d = 1 4 5 10
//   2. B = 1: buy on day 1, ratio 1/1
//   3. d = 0 (no ski day: both pay 0)
//   4. d = B - 1, B, B + 1 around the threshold
//   5. B = 2: ratio 3/2
//   6. B = 6: (2B - 1)/B = 11/6 is already reduced; the brute force reduces its own fraction
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;
mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }
void print(long long B, const vector<long long>& d) {
    printf("%lld %d\n", B, (int)d.size());
    for (size_t i = 0; i < d.size(); ++i) printf("%lld%c", d[i], i + 1 == d.size() ? '\n' : ' ');
}
int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") {
        switch (seed) {
            case 1: print(5, {1, 4, 5, 10}); break;
            case 2: print(1, {1, 2, 7}); break;
            case 3: print(4, {0}); break;
            case 4: print(9, {8, 9, 10}); break;
            case 5: print(2, {1, 2, 3}); break;
            case 6: print(6, {6, 12, 1}); break;
            default: return 3;
        }
        return 0;
    }
    bool big = mode == "max";
    long long B = big ? rnd(1, 1000000000) : rnd(1, 12);
    int q = big ? 100000 : (int)rnd(1, 8);
    vector<long long> d(q);
    for (auto& x : d) x = big ? rnd(0, 1000000000) : rnd(0, 30);
    print(B, d);
    return 0;
}
