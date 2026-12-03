// Test generator for Library Checker Discrete Logarithm Mod: T, then T lines "X Y M"
// (1 <= T <= 100, 0 <= X, Y < M, 1 <= M <= 10^9); print the least K >= 0 with X^K = Y (mod M), or -1.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  T <= 8 cases with M <= 300; Y is a power of X half of the time, random otherwise
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    T = 100 cases with M near 10^9; by seed % 4: random X, Y (mostly -1: the full scan);
//          Y = X^K for random K (answers up to 10^9); prime M with a primitive root X and K near M;
//          even M = 2^s * odd with X sharing factors with M (the gcd reduction runs)
// Edge cases (all M <= 2 * 10^6, so the O(M) brute force is fast):
//   1. the statement sample (7 cases)
//   2. M = 1, X = 0 and Y = 1 cases: 0^0 = 1, so "0 0 1", "0 1 7" and "5 1 7" give 0, "0 0 7" gives 1
//   3. X = 1 and the order of X smaller than the table: "1 2 9" (-1), "3 3 13" (1, a repeated baby step)
//   4. the answer lies inside the gcd reduction: X = 2, M = 2^20, Y = 1, 2, 8, 2^19, 0, 6, 3
//   5. M = 999983 (prime), X = 5 (a primitive root): answers 0, 1, n - 1, n, n + 1, n^2 - 1, M - 2
//      around the table size n = floor(sqrt(M)) + 1
//   6. composite M = 2^4 * 3^3 * 7 * 13 * 11 with X = 6, 12, 42 and Y = X^K for K = 0..9, 500, plus Y = 5
//   7. the subgroup of X misses Y: "5 2 11", "4 3 7", "2 3 7", "10 3 999" (all -1)
//   8. 30 random cases with M <= 2 * 10^6 and Y = X^K (often non-coprime)
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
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
struct Q { ll x, y, m; };
void print(const vector<Q>& qs) {
    printf("%zu\n", qs.size());
    for (auto& q : qs) printf("%lld %lld %lld\n", q.x, q.y, q.m);
}
bool edge(int c) {
    vector<Q> qs;
    switch (c) {
        case 1: qs = {{2, 1, 5}, {4, 7, 10}, {8, 6, 10}, {5, 2, 11}, {5, 9, 11}, {0, 0, 1}, {0, 2, 4}}; break;
        case 2: qs = {{0, 0, 1}, {0, 1, 7}, {5, 1, 7}, {0, 0, 7}, {0, 3, 7}, {0, 0, 2}, {1, 0, 2}}; break;
        case 3: qs = {{1, 2, 9}, {1, 1, 9}, {3, 3, 13}, {3, 9, 13}, {3, 1, 13}}; break;
        case 4: {
            ll m = 1 << 20;
            for (ll y : {1LL, 2LL, 8LL, 1LL << 19, 0LL, 6LL, 3LL}) qs.push_back({2, y, m});
            qs.push_back({6, 36, m});
            qs.push_back({6, 0, m});
            break;
        }
        case 5: {
            ll m = 999983, n = 1000;  // floor(sqrt(999983)) + 1
            for (ll k : {0LL, 1LL, n - 1, n, n + 1, n * n - 1 - 2000, m - 2}) qs.push_back({5, pw(5, k, m), m});
            break;
        }
        case 6: {
            ll m = 16LL * 27 * 7 * 13 * 11;
            for (ll x : {6LL, 12LL, 42LL}) {
                for (ll k : {0LL, 1LL, 2LL, 3LL, 4LL, 5LL, 9LL, 500LL}) qs.push_back({x, pw(x, k, m), m});
                qs.push_back({x, 5, m});
            }
            break;
        }
        case 7: qs = {{5, 2, 11}, {4, 3, 7}, {2, 3, 7}, {10, 3, 999}}; break;
        case 8:
            rng.seed(8);
            for (int i = 0; i < 30; ++i) {
                ll m = rnd(2, 2000000), x = rnd(0, m - 1);
                qs.push_back({x, pw(x, rnd(0, 3000000), m), m});
            }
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
        int kind = seed % 4;
        for (int i = 0; i < 100; ++i) {
            ll m = rnd(900000000, 1000000000), x, y;
            if (kind == 0) x = rnd(0, m - 1), y = rnd(0, m - 1);
            else if (kind == 1) x = rnd(0, m - 1), y = pw(x, rnd(0, m), m);
            else if (kind == 2) {
                m = 999999937;  // prime; 11 is its smallest primitive root
                x = 11, y = pw(11, rnd(m - 100000, m - 2), m);
            } else {
                m = (1LL << rnd(1, 20)) * rnd(1, 900);
                while (m * 3 <= 1000000000) m *= 3;  // M = 2^s * odd, between 3.3 * 10^8 and 10^9
                x = rnd(1, 1000) * 6 % m, y = rnd(0, 1) ? pw(x, rnd(0, m), m) : rnd(0, m - 1);
            }
            qs.push_back({x, y, m});
        }
    } else {
        int t = (int)rnd(1, 8);
        for (int i = 0; i < t; ++i) {
            ll m = rnd(1, 300), x = rnd(0, m - 1);
            ll y = rnd(0, 1) ? pw(x, rnd(0, 600), m) : rnd(0, m - 1);
            qs.push_back({x, y, m});
        }
    }
    print(qs);
}
