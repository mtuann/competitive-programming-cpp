// Test generator for Library Checker Binomial Coefficient (Prime Mod): "T m", then T lines "n k"
// (1 <= T <= 10^6, m prime <= 2^30, 0 <= n, k < min(m, 10^7); k > n is allowed and gives 0).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  T <= 20 cases, m a random prime below 3000 or a large prime, n, k < min(m, 300)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    T = 10^6 cases, n, k < 10^7; m = 1073741789 (the largest prime below 2^30) or 10000019
// Edge cases (all k <= 3000, so the O(k log m) brute force is fast):
//   1. the first statement sample (m = 10007)
//   2. the second statement sample (m = 2: n, k in {0, 1})
//   3. m = 3, every n, k < 3 (k > n gives 0)
//   4. m = 1073741789, n near 10^7 with k <= 3000 and k = n - small
//   5. m = 10007, n = m - 1 with every k (C(p - 1, k) = (-1)^k mod p)
//   6. m = 998244353, k = 0 and k = n for n up to 10^7 - 1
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
bool is_prime(ll n) {
    if (n < 2) return false;
    for (ll d = 2; d * d <= n; ++d)
        if (n % d == 0) return false;
    return true;
}
bool edge(int c) {
    rng.seed(c);
    vector<pair<ll, ll>> q;
    ll m = 0;
    switch (c) {
        case 1: m = 10007, q = {{4, 2}, {5, 4}, {100, 50}}; break;
        case 2: m = 2, q = {{0, 0}, {0, 1}, {1, 1}, {1, 0}}; break;
        case 3: m = 3; for (ll n = 0; n < 3; ++n) for (ll k = 0; k < 3; ++k) q.push_back({n, k}); break;
        case 4: m = 1073741789; for (int i = 0; i < 20; ++i) { ll n = rnd(9990000, 9999999), k = rnd(0, 3000); q.push_back({n, i % 2 ? k : n - k}); } break;
        case 5: m = 10007; for (ll k = 0; k < 10007; k += 3) q.push_back({10006, k}); break;
        case 6: m = 998244353; for (ll n : {0LL, 1LL, 2LL, 9999999LL}) q.push_back({n, 0}), q.push_back({n, n}); break;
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
        m = seed % 2 ? 1073741789 : 10000019;
        for (int i = 0; i < 1000000; ++i) q.push_back({rnd(0, 9999999), rnd(0, 9999999)});
    } else {
        if (rng() % 2) {
            do m = rnd(2, 3000); while (!is_prime(m));
        } else m = 1000000007;
        ll lim = min<ll>(m, 300);
        int t = (int)rnd(1, 20);
        for (int i = 0; i < t; ++i) q.push_back({rnd(0, lim - 1), rnd(0, lim - 1)});
    }
    print(m, q);
}
