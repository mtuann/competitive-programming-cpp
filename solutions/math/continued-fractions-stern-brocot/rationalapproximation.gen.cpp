// Test generator for Library Checker Rational Approximation: T, then T lines "N x y" (1 <= T <= 10^5,
// 1 <= N, x, y <= 10^9, x/y may be unreduced).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  T <= 8 cases with N <= 40 and x, y <= 60 (the O(N^2) brute force)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    T = 10^5 cases with N, x, y up to 10^9; by seed % 3: random; consecutive Fibonacci numbers
//          (the longest continued fractions); long runs (x/y near an integer or near 1/integer)
// Edge cases (all N <= 300, so the brute force is fast):
//   1. the statement sample, with N reduced to brute-force size where needed (5 cases)
//   2. N = 1: x/y below, at and above 1 ("1 1 2", "1 1 1", "1 3 1")
//   3. x/y below 1/N and above N/1: the fallbacks 0 1 and 1 0
//   4. x/y in S, given unreduced (6/4, 300/200, 10/10): both answers equal x/y reduced
//   5. x/y equal to a fraction outside S (p or q > N), and N at the mediant boundary
//   6. ratios of consecutive Fibonacci numbers, N around a Fibonacci number
//   7. long runs: x/y just above 7, just above and below 1, near 1/299 and 299, and 1/300 with N = 299
//   8. 40 random cases with N <= 300, x, y <= 2000
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;
typedef long long ll;

mt19937_64 rng;
ll rnd(ll lo, ll hi) { return lo + (ll)(rng() % (unsigned long long)(hi - lo + 1)); }
struct Q { ll n, x, y; };
void print(const vector<Q>& qs) {
    printf("%zu\n", qs.size());
    for (auto& q : qs) printf("%lld %lld %lld\n", q.n, q.x, q.y);
}
bool edge(int c) {
    vector<Q> qs;
    switch (c) {
        case 1: qs = {{7, 3, 10}, {9, 3, 6}, {2, 7, 3}, {300, 314159265, 100000000}, {300, 198264837, 861210737}}; break;
        case 2: qs = {{1, 1, 2}, {1, 1, 1}, {1, 3, 1}, {1, 1, 1000000000}, {1, 1000000000, 1}}; break;
        case 3: qs = {{10, 1, 11}, {10, 11, 1}, {10, 1, 1000000000}, {10, 1000000000, 1}, {300, 1, 301}, {300, 301, 1}}; break;
        case 4: qs = {{2, 6, 4}, {3, 300, 200}, {5, 10, 10}, {300, 600, 4}, {300, 1, 1}}; break;
        case 5: qs = {{4, 3, 5}, {5, 5, 7}, {7, 5, 7}, {12, 12, 13}, {12, 13, 12}, {6, 7, 9}}; break;
        case 6: {
            ll f[40] = {1, 1};
            for (int i = 2; i < 40; ++i) f[i] = f[i - 1] + f[i - 2];
            for (int i = 3; i < 13; ++i) qs.push_back({f[i], f[i + 10], f[i + 11]}), qs.push_back({f[i] + 1, f[i + 11], f[i + 10]});
            break;
        }
        case 7: qs = {{300, 999999999, 142857142}, {300, 1000000000, 999999999}, {300, 999999999, 1000000000},
                      {300, 1000000, 299000001}, {300, 299000001, 1000000}, {299, 1, 300}};
            break;
        case 8:
            for (int i = 0; i < 40; ++i) qs.push_back({rnd(1, 300), rnd(1, 2000), rnd(1, 2000)});
            break;
        default: return false;
    }
    print(qs);
    return true;
}
int main(int argc, char** argv) {
    ll seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<Q> qs;
    if (mode == "max") {
        const ll M = 1000000000;
        ll f[50] = {1, 1};
        for (int i = 2; i < 50; ++i) f[i] = f[i - 1] + f[i - 2];  // f[43] > 10^9
        for (int i = 0; i < 100000; ++i) {
            ll n = rnd(1, M), x = rnd(1, M), y = rnd(1, M);
            if (seed % 3 == 1) {
                int j = (int)rnd(20, 42);
                x = f[j], y = f[j - 1];
                if (rng() & 1) swap(x, y);
                n = rnd(f[j - 3], M);
            } else if (seed % 3 == 2) {
                ll k = rnd(1, 1000);
                x = k * rnd(1, M / 1000) + 1, y = x / k + (x % k == 0 ? 0 : 1);
                if (rng() & 1) swap(x, y);
                x = min(max(x, 1LL), M), y = min(max(y, 1LL), M);
            }
            qs.push_back({n, x, y});
        }
    } else {
        int t = (int)rnd(1, 8);
        for (int i = 0; i < t; ++i) qs.push_back({rnd(1, 40), rnd(1, 60), rnd(1, 60)});
    }
    print(qs);
    return 0;
}
