// Test generator for Library Checker Binomial Coefficient: "T m", then T lines "n k"
// (1 <= T <= 2 * 10^5, 1 <= m <= 10^6, 0 <= k <= n <= 10^18).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  T <= 30 cases with n <= 300 and a random m <= 1000 (often with repeated prime factors)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    T = 2 * 10^5 cases with n up to 10^18; m by seed % 4: 2^19 = 524288 (the deepest prime power
//          of 2), 3^12 = 531441, 999983 (the largest prime: the biggest table), 720720 = 2^4 * 3^2 * 5 * 7 * 11 * 13
// Edge cases (all n <= 2000, so Pascal's triangle is the brute force):
//   1. the first statement sample with m = 10007 cut to n <= 2000: C(4, 2), C(0, 0), C(2000, 1000)
//   2. the second statement sample: m = 60, C(20, k) for k = 0..10
//   3. m = 1 (every answer is 0)
//   4. m = 2^10 = 1024: every k for n = 64, 100, 1023, 1024 (carries in base 2)
//   5. m = 3^6 = 729, k = 0 and k = n, n up to 2000
//   6. m = 4: the composite base where plain Lucas fails (C(4, 2) = 6 = 2 mod 4)
//   7. m = 999983 (prime): Lucas with one digit, n < m
//   8. m = 720720 with 200 random (n, k), n <= 2000
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <utility>
#include <vector>
using namespace std;
typedef long long ll;
mt19937_64 rng;
ll rnd(ll lo, ll hi) { return lo + (ll)(rng() % (unsigned long long)(hi - lo + 1)); }
void print(ll m, const vector<pair<ll, ll>>& q) {
    printf("%zu %lld\n", q.size(), m);
    for (auto& [n, k] : q) printf("%lld %lld\n", n, k);
}
bool edge(int c) {
    rng.seed(c);
    vector<pair<ll, ll>> q;
    ll m = 0;
    switch (c) {
        case 1: m = 10007, q = {{4, 2}, {0, 0}, {2000, 1000}}; break;
        case 2: m = 60; for (ll k = 0; k <= 10; ++k) q.push_back({20, k}); break;
        case 3: m = 1, q = {{0, 0}, {5, 2}, {2000, 7}}; break;
        case 4: m = 1024; for (ll n : {64, 100, 1023, 1024}) for (ll k = 0; k <= n; k += (n > 200 ? 7 : 1)) q.push_back({n, k}); break;
        case 5: m = 729; for (ll n : {0, 1, 2, 3, 728, 729, 730, 2000}) q.push_back({n, 0}), q.push_back({n, n}), q.push_back({n, n / 2}); break;
        case 6: m = 4; for (ll n = 0; n <= 12; ++n) for (ll k = 0; k <= n; ++k) q.push_back({n, k}); break;
        case 7: m = 999983; for (int i = 0; i < 50; ++i) { ll n = rnd(0, 2000); q.push_back({n, rnd(0, n)}); } break;
        case 8: m = 720720; for (int i = 0; i < 200; ++i) { ll n = rnd(0, 2000); q.push_back({n, rnd(0, n)}); } break;
        default: return false;
    }
    print(m, q);
    return true;
}
int main(int argc, char** argv) {
    ll seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    rng.seed(seed);
    vector<pair<ll, ll>> q;
    ll m;
    if (mode == "max") {
        const ll ms[4] = {524288, 531441, 999983, 720720};
        m = ms[seed % 4];
        for (int i = 0; i < 200000; ++i) {
            ll n = rnd(0, 1000000000000000000LL);
            q.push_back({n, i % 2 ? rnd(0, n) : rnd(0, 1000)});
            if (q.back().second > n) q.back().second = n;
        }
    } else {
        const ll small_m[] = {2, 4, 8, 9, 12, 27, 36, 49, 60, 64, 72, 100, 121, 125, 128, 243, 256, 360, 512, 625, 720, 729, 997, 1000};
        m = rng() % 3 ? small_m[rng() % 24] : rnd(1, 1000);
        int t = (int)rnd(1, 30);
        for (int i = 0; i < t; ++i) { ll n = rnd(0, 300); q.push_back({n, rnd(0, n)}); }
    }
    print(m, q);
}
