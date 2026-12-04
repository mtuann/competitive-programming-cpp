// Test generator for Luogu P2397 yyy loves Maths VI (mode): 1 <= n <= 2*10^6 + 1, 1 <= a_i < 2^31, some value
// occurs more than n/2 times. Prints n, then the n values on one line.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n <= 15, values from a small alphabet, the majority planted with floor(n/2) + 1 to n copies
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 2*10^6 + 1; shape by seed % 3: 0 exactly n/2 + 1 copies of the majority, shuffled; 1 the other
//          values first, then the majority (the candidate changes until the very end); 2 alternating majority
//          and one other value, majority at both ends
// Edge cases:
//   1. n = 1
//   2. all values equal, n = 7
//   3. the sample: 5 / 2 3 3 3 3
//   4. the majority has exactly floor(n/2) + 1 copies, all at the end (n = 9)
//   5. values 1 and 2^31 - 1 (the limits), the large one is the majority
//   6. n = 2: both equal
//   7. alternating majority / other, odd n = 11, starting with the majority
//   8. the counter drops to 0 several times before the majority takes over
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;
using ll = long long;

mt19937_64 rng;
ll rnd(ll lo, ll hi) { return lo + (ll)(rng() % (unsigned long long)(hi - lo + 1)); }

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed * 1000003ULL + 5);
    vector<ll> a;
    const ll TOP = (1LL << 31) - 1;
    if (mode == "edge") {
        switch (seed) {
            case 1: a = {rnd(1, TOP)}; break;
            case 2: a.assign(7, 42); break;
            case 3: a = {2, 3, 3, 3, 3}; break;
            case 4: a = {1, 2, 3, 4, 7, 7, 7, 7, 7}; break;
            case 5: a = {1, TOP, 1, TOP, TOP}; break;
            case 6: a = {5, 5}; break;
            case 7: for (int i = 0; i < 11; ++i) a.push_back(i % 2 ? 100 + i : 9); break;
            case 8: a = {1, 2, 3, 4, 5, 6, 9, 9, 9, 9, 9, 9, 9}; break;
            default: return 3;
        }
    } else if (mode == "max") {
        int n = 2000001, shape = seed % 3;
        ll maj = rnd(1, TOP), half = n / 2 + 1;
        if (shape == 0) {
            a.assign(half, maj);
            while ((int)a.size() < n) { ll x = rnd(1, TOP); if (x != maj) a.push_back(x); }
            shuffle(a.begin(), a.end(), rng);
        } else if (shape == 1) {
            while ((int)a.size() < n - half) { ll x = rnd(1, TOP); if (x != maj) a.push_back(x); }
            while ((int)a.size() < n) a.push_back(maj);
        } else {
            for (int i = 0; i < n; ++i) a.push_back(i % 2 ? (maj == 1 ? 2 : 1) : maj);
        }
    } else {
        int n = rnd(1, 15), alpha = rnd(1, 4);
        ll maj = rnd(1, alpha + 1);
        int copies = rnd(n / 2 + 1, n);
        a.assign(copies, maj);
        while ((int)a.size() < n) { ll x = rnd(1, alpha + 1); if (x != maj) a.push_back(x); }
        shuffle(a.begin(), a.end(), rng);
    }
    printf("%d\n", (int)a.size());
    for (size_t i = 0; i < a.size(); ++i) printf(i ? " %lld" : "%lld", a[i]);
    printf("\n");
    return 0;
}
