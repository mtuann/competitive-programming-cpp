// Test generator for Library Checker Sqrt Mod: T, then T lines "Y P" (P prime, 2 <= P <= 1e9, 0 <= Y < P).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  T <= 8 queries with a random prime P < 300 (2 and 3 included), Y random in [0, P)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    T = 1e5 queries, half the Y squares; by seed % 3: 200 random primes up to 1e9; the primes
//          with the longest power-of-two part below 1e9 (998244353, 469762049, 167772161, 754974721),
//          where Tonelli-Shanks loops longest; one prime 999999937 with every Y a square
// Edge cases:
//   1. the statement sample: Y = 0 .. 4, P = 5
//   2. P = 2 and P = 3 with every Y
//   3. every Y for P = 41 (s = 3; the worked example Y = 5 has root 13 or 28)
//   4. every Y for P = 97 (s = 5) and P = 17 (q = 1, s = 4)
//   5. Y = 0, 1, P - 1 for the four largest primes below 1e9, both P = 1 and P = 3 (mod 4)
//      (-1 is a square iff P = 1 mod 4)
//   6. large s: 998244353 (s = 23), 469762049 (s = 26), 167772161 (s = 25), 754974721 (s = 24) with
//      Y = 1, P - 1, 2, 3, a square of a random x and a non-residue times a square
//   7. primes whose smallest non-residue is large (1201: z = 11, 102001: z = 23, 9471361: z = 19), every Y < 50
//   8. the 20 largest primes up to 1e9, one random Y each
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
ll pw(ll a, ll e, ll m) {
    ll r = 1 % m;
    for (a %= m; e; e >>= 1, a = (__int128)a * a % m)
        if (e & 1) r = (__int128)r * a % m;
    return r;
}
bool is_prime(ll n) {  // deterministic Miller-Rabin for n < 3.4e14
    if (n < 2) return false;
    for (ll p : {2, 3, 5, 7, 11, 13, 17})
        if (n % p == 0) return n == p;
    ll d = n - 1;
    int s = 0;
    while (d % 2 == 0) d /= 2, ++s;
    for (ll a : {2, 3, 5, 7, 11, 13, 17}) {
        ll x = pw(a, d, n);
        if (x == 1 || x == n - 1) continue;
        bool comp = true;
        for (int r = 1; r < s && comp; ++r) {
            x = (__int128)x * x % n;
            if (x == n - 1) comp = false;
        }
        if (comp) return false;
    }
    return true;
}
ll rand_prime(ll lo, ll hi) {
    for (;;) {
        ll p = rnd(lo, hi);
        if (is_prime(p)) return p;
    }
}
ll non_residue(ll p) {
    ll z = 2;
    while (pw(z, (p - 1) / 2, p) != p - 1) ++z;
    return z;
}
vector<pair<ll, ll>> q;
void all_y(ll p) {
    for (ll y = 0; y < p; ++y) q.push_back({y, p});
}

int main(int argc, char** argv) {
    ll seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed * 1000003 + 17);
    if (mode == "small") {
        int t = (int)rnd(1, 8);
        for (int i = 0; i < t; ++i) {
            ll p = rnd(0, 4) == 0 ? rnd(2, 3) : rand_prime(2, 300);
            q.push_back({rnd(0, p - 1), p});
        }
    } else if (mode == "edge") {
        switch (seed) {
            case 1: all_y(5); break;
            case 2: all_y(2), all_y(3); break;
            case 3: all_y(41); break;
            case 4: all_y(97), all_y(17); break;
            case 5:
                for (ll p : {999999937LL, 999999929LL, 999999893LL, 999999883LL})
                    for (ll y : {0LL, 1LL, p - 1}) q.push_back({y, p});
                break;
            case 6:
                for (ll p : {998244353LL, 469762049LL, 167772161LL, 754974721LL}) {
                    ll z = non_residue(p);
                    for (ll y : {1LL, p - 1, 2LL, 3LL}) q.push_back({y, p});
                    for (int i = 0; i < 4; ++i) {
                        ll x = rnd(1, p - 1), s = (__int128)x * x % p;
                        q.push_back({s, p});
                        q.push_back({(ll)((__int128)s * z % p), p});
                    }
                }
                break;
            case 7:
                for (ll p : {1201LL, 102001LL, 9471361LL})
                    for (ll y = 0; y < 50; ++y) q.push_back({y, p});
                break;
            case 8:
                for (ll p = 1000000000, c = 0; c < 20; --p)
                    if (is_prime(p)) q.push_back({rnd(0, p - 1), p}), ++c;
                break;
            default: return 3;
        }
    } else {  // max
        int t = 100000;
        vector<ll> ps;
        if (seed % 3 == 0) {
            for (int i = 0; i < 200; ++i) ps.push_back(rand_prime(2, 1000000000));
        } else if (seed % 3 == 1) {
            ps = {998244353, 469762049, 167772161, 754974721};
        } else {
            ps = {999999937};
        }
        for (int i = 0; i < t; ++i) {
            ll p = ps[rng() % ps.size()];
            ll x = rnd(0, p - 1);
            bool square = seed % 3 == 2 || rng() % 2 == 0;
            q.push_back({square ? (ll)((__int128)x * x % p) : x, p});
        }
    }
    printf("%zu\n", q.size());
    for (auto& [y, p] : q) printf("%lld %lld\n", y, p);
    return 0;
}
