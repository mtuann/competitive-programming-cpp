// Test generator for Library Checker Kth Root (Mod): T, then T lines "K Y P"
// (1 <= T <= 5000, 0 <= K <= 1e9, P prime, 2 <= P <= 1e9, 0 <= Y < P; 0^0 = 1).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  T <= 8 queries, P a random prime below 200 (2 and 3 often), K random in [0, 400], Y random
//          or a K-th power
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    T = 5000 queries, P up to 1e9; by seed % 3: random primes, K and Y (half of the Y are K-th
//          powers); K = 2 with primes P = 1 (mod 4) near 1e9 (the BSGS branch with the largest
//          subgroup, m = (P - 1) / 2); P = 845404561 (P - 1 has 1280 divisors) with K = a random
//          divisor of P - 1 times a random number
// Edge cases:
//   1. the statement sample
//   2. K = 0: Y = 0, 1, 2 for P = 2, 3, 11, 998244353 (only Y = 1 has a root, 0^0 = 1 included)
//   3. Y = 0 with K = 1, 2, 1e9 (root 0), and every (K, Y) with K <= 5 for P = 2
//   4. every (K, Y) with 0 <= K <= 14 for P = 13 (d = gcd(K, 12) takes every divisor of 12)
//   5. every Y for P = 41 with K = 2, 3, 4, 5, 8, 10, 20, 40
//   6. K a multiple of P - 1 (K = P - 1, 2(P - 1)): only Y = 0 and Y = 1 have roots
//   7. P = 998244353 (P - 1 = 119 * 2^23) with K = 2, 3, 7, 119, 2^23, 7 * 2^23, and Y random or a K-th power
//   8. the safe prime 999999503 ((P - 1) / 2 prime) with K = 2, (P - 1) / 2, P - 2, and the largest
//      P = 1 (mod 4), 999999937, with K = 2, 4, 1e9
//   9. K = 1e9 and K = 999999999 with primes near 1e9, Y random or a K-th power
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <tuple>
#include <vector>
using namespace std;
typedef long long ll;

mt19937_64 rng;
ll rnd(ll lo, ll hi) { return lo + (ll)(rng() % (unsigned long long)(hi - lo + 1)); }
ll pw(ll a, ll e, ll m) {
    ll r = 1 % m;
    for (a %= m; e; e >>= 1, a = (__int128)a * a % m)
        if (e & 1) r = (__int128)r * a % m;
    return r;
}
bool is_prime(ll n) {
    if (n < 2) return false;
    for (ll d = 2; d * d <= n; ++d)
        if (n % d == 0) return false;
    return true;
}
ll rand_prime(ll lo, ll hi) {
    for (;;) {
        ll p = rnd(lo, hi);
        if (is_prime(p)) return p;
    }
}
vector<tuple<ll, ll, ll>> q;  // K, Y, P
void add(ll k, ll y, ll p) { q.push_back({k, y, p}); }
void add_power(ll k, ll p) { add(k, pw(rnd(0, p - 1), k, p), p); }  // a Y that surely has a root

int main(int argc, char** argv) {
    ll seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed * 1000003 + 29);
    if (mode == "small") {
        int t = (int)rnd(1, 8);
        for (int i = 0; i < t; ++i) {
            ll p = rnd(0, 3) == 0 ? rnd(2, 3) : rand_prime(2, 200), k = rnd(0, 400);
            if (rnd(0, 1)) add_power(k, p);
            else add(k, rnd(0, p - 1), p);
        }
    } else if (mode == "edge") {
        switch (seed) {
            case 1: add(0, 10, 11), add(10, 9, 11), add(1, 1, 2), add(5, 4, 13), add(0, 8, 11); break;
            case 2:
                for (ll p : {2LL, 3LL, 11LL, 998244353LL})
                    for (ll y : {0LL, 1LL, 2LL})
                        if (y < p) add(0, y, p);
                break;
            case 3:
                for (ll p : {3LL, 999999937LL})
                    for (ll k : {1LL, 2LL, 1000000000LL}) add(k, 0, p);
                for (ll k = 0; k <= 5; ++k)
                    for (ll y = 0; y < 2; ++y) add(k, y, 2);
                break;
            case 4:
                for (ll k = 0; k <= 14; ++k)
                    for (ll y = 0; y < 13; ++y) add(k, y, 13);
                break;
            case 5:
                for (ll k : {2, 3, 4, 5, 8, 10, 20, 40})
                    for (ll y = 0; y < 41; ++y) add(k, y, 41);
                break;
            case 6:
                for (ll p : {41LL, 998244353LL, 999999937LL})
                    for (ll k : {p - 1, 2 * (p - 1)})
                        for (ll y : {0LL, 1LL, 2LL, p - 1}) add(k, y, p);
                break;
            case 7:
                for (ll k : {2LL, 3LL, 7LL, 119LL, 1LL << 23, 7LL << 23}) {
                    add(k, rnd(0, 998244352), 998244353);
                    add_power(k, 998244353);
                }
                break;
            case 8:
                for (ll k : {2LL, 499999751LL, 999999501LL}) {
                    add(k, rnd(0, 999999502), 999999503);
                    add_power(k, 999999503);
                }
                for (ll k : {2LL, 4LL, 1000000000LL}) {
                    add(k, rnd(0, 999999936), 999999937);
                    add_power(k, 999999937);
                }
                break;
            case 9:
                for (int i = 0; i < 6; ++i) {
                    ll p = rand_prime(900000000, 1000000000);
                    for (ll k : {1000000000LL, 999999999LL}) add(k, rnd(0, p - 1), p), add_power(k, p);
                }
                break;
            default: return 3;
        }
    } else {  // max
        int t = 5000;
        vector<ll> ps;
        if (seed % 3 == 1)
            while (ps.size() < 50) {
                ll p = rand_prime(900000000, 1000000000);
                if (p % 4 == 1) ps.push_back(p);
            }
        else if (seed % 3 == 0)
            for (int i = 0; i < 300; ++i) ps.push_back(rand_prime(2, 1000000000));
        vector<ll> divs;
        for (ll d = 1; d <= 845404560; ++d) {
            if (d * d > 845404560) break;
            if (845404560 % d == 0) divs.push_back(d), divs.push_back(845404560 / d);
        }
        for (int i = 0; i < t; ++i) {
            ll p, k;
            if (seed % 3 == 0) p = ps[rng() % ps.size()], k = rnd(0, 1000000000);
            else if (seed % 3 == 1) p = ps[rng() % ps.size()], k = 2;
            else {
                p = 845404561;
                ll d = divs[rng() % divs.size()];
                k = d * rnd(1, 1000000000 / d);
            }
            if (rng() % 2) add_power(k, p);
            else add(k, rnd(0, p - 1), p);
        }
    }
    printf("%zu\n", q.size());
    for (auto& [k, y, p] : q) printf("%lld %lld %lld\n", k, y, p);
    return 0;
}
