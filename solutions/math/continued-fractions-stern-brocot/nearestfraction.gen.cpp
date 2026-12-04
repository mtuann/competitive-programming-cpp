// Test generator for AtCoder ABC333 G Nearest Fraction: a line "r" (0 < r < 1, at most 18 decimal places,
// written as 0.ddd) and a line "N" (1 <= N <= 10^10).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  N <= 60, r with 1..6 decimals (the O(N^2) brute force)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N up to 10^10, r with 18 decimals; by seed % 3: random digits; r near a fraction with a
//          denominator just above N (the two neighbors almost tie); r = 0.000...01 or 0.999...9
// Edge cases (all N <= 60):
//   1-4. the four statement samples, with N of sample 3 and 4 reduced to 60
//   5. r = 0.5, N = 1: 0/1 and 1/1 tie, print the smaller (0 1)
//   6. r = 0.000000000000000001, N = 60: 0 1
//   7. r = 0.999999999999999999, N = 60: 1 1
//   8. r = 0.25 exactly, N = 4 (r itself is a candidate) and r = 0.250 with trailing zero, N = 3
//   9. r = 0.45, N = 5 (sample 2: a tie between 2/5 and 1/2)
//  10. r = 0.5, N = 2 (r is exactly 1/2)
//  11. r = 0.3 with 18 decimals 0.300000000000000000, N = 60
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
using namespace std;
typedef long long ll;

mt19937_64 rng;
ll rnd(ll lo, ll hi) { return lo + (ll)(rng() % (unsigned long long)(hi - lo + 1)); }
string digits_of(ll v, int d) {  // v / 10^d written with exactly d decimals
    string s = to_string(v);
    while ((int)s.size() < d) s = "0" + s;
    return "0." + s;
}
int main(int argc, char** argv) {
    ll seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    string r;
    ll n;
    if (mode == "edge") {
        switch (seed) {
            case 1: r = "0.333", n = 33; break;
            case 2: r = "0.45", n = 5; break;
            case 3: r = "0.314159265358979323", n = 60; break;
            case 4: r = "0.007735339533561113", n = 60; break;
            case 5: r = "0.5", n = 1; break;
            case 6: r = "0.000000000000000001", n = 60; break;
            case 7: r = "0.999999999999999999", n = 60; break;
            case 8: r = "0.25", n = 4; break;
            case 9: r = "0.250", n = 3; break;
            case 10: r = "0.5", n = 2; break;
            case 11: r = "0.300000000000000000", n = 60; break;
            default: return 3;
        }
    } else if (mode == "max") {
        const ll E18 = 1000000000000000000LL;
        n = rnd(1, 10000000000LL);
        ll v = rnd(1, E18 - 1);
        if (seed % 3 == 1) {  // just above or below p / q with q slightly larger than N
            ll q = n + rnd(1, 1000), p = rnd(1, q - 1);
            v = (ll)((__int128)p * E18 / q) + (ll)rnd(-3, 3);
            v = max(1LL, min(E18 - 1, v));
        } else if (seed % 3 == 2) {
            v = (rng() & 1) ? rnd(1, 9) : E18 - rnd(1, 9);
        }
        r = digits_of(v, 18);
    } else {
        int d = (int)rnd(1, 6);
        ll p10 = 1;
        for (int i = 0; i < d; ++i) p10 *= 10;
        r = digits_of(rnd(1, p10 - 1), d);
        n = rnd(1, 60);
    }
    printf("%s\n%lld\n", r.c_str(), n);
    return 0;
}
