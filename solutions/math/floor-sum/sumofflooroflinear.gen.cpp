// Test generator for Library Checker Sum of Floor of Linear: T, then T lines "N M A B"
// (1 <= T <= 10^5, 1 <= N, M <= 10^9, 0 <= A, B < M); print sum_{i<N} floor((A i + B) / M).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  T <= 10 cases with N <= 30, M <= 40; one seed in three with M <= 6 (many swaps of the loop)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    T = 10^5 cases at the limits; by seed % 4: random N, M, A, B; N = M = 10^9 with A = B = M - 1
//          (the largest answer, 5 * 10^17); Fibonacci M and A (the most rounds of the loop); A = 1 or tiny M
// Edge cases (the sum of N stays below 10^7, so the O(N) brute force is fast):
//   1. the statement sample, with its last case shrunk to N = 2 * 10^6 (the brute force is O(N))
//   2. N = 1: "1 1 0 0", "1 7 6 6", "1 10^9 10^9-1 10^9-1" (only i = 0: floor(B / M) = 0)
//   3. A = 0 (every term is floor(B / M) = 0) and M = 1 (A = B = 0)
//   4. A = B = M - 1 with M = 10^9 and N = 2 * 10^6: A * i overflows 32-bit int, answer about 2 * 10^12
//   5. consecutive Fibonacci numbers M = F(k), A = F(k-1) up to 10^9: the longest Euclid chain
//   6. every (N, M, A, B) with N <= 6, M <= 5, A, B < M (after a swap, B can exceed the new M)
//   7. A divides M, gcd(A, M) > 1, A = 1, A = M / 2 with M even and odd
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;
typedef long long ll;

mt19937_64 rng;
ll rnd(ll lo, ll hi) { return lo + (ll)(rng() % (unsigned long long)(hi - lo + 1)); }
struct Q { ll n, m, a, b; };
void print(const vector<Q>& qs) {
    printf("%zu\n", qs.size());
    for (auto& q : qs) printf("%lld %lld %lld %lld\n", q.n, q.m, q.a, q.b);
}
const ll E9 = 1000000000;
bool edge(int c) {
    vector<Q> qs;
    switch (c) {
        case 1: qs = {{4, 10, 6, 3}, {6, 5, 4, 3}, {1, 1, 0, 0}, {31415, 92653, 58979, 32384}, {2000000, E9, E9 - 1, E9 - 1}}; break;
        case 2: qs = {{1, 1, 0, 0}, {1, 7, 6, 6}, {1, E9, E9 - 1, E9 - 1}}; break;
        case 3: qs = {{1000, 7, 0, 6}, {1000, E9, 0, E9 - 1}, {1000, 1, 0, 0}, {1, 1, 0, 0}}; break;
        case 4: qs = {{2000000, E9, E9 - 1, E9 - 1}, {2000000, E9, E9 - 1, 0}, {3, E9, E9 - 1, E9 - 1}}; break;
        case 5: {
            ll f0 = 1, f1 = 2;
            while (f0 + f1 <= E9) {
                ll f2 = f0 + f1;
                f0 = f1, f1 = f2;
                qs.push_back({100000, f1, f0, f1 - 1});
                qs.push_back({100000, f1, f0, 0});
            }
            break;
        }
        case 6:
            for (ll n = 1; n <= 6; ++n)
                for (ll m = 1; m <= 5; ++m)
                    for (ll a = 0; a < m; ++a)
                        for (ll b = 0; b < m; ++b) qs.push_back({n, m, a, b});
            break;
        case 7: qs = {{500000, E9, 500000000, 1}, {500000, E9, 250000000, E9 - 1}, {500000, 999999999, 333333333, 5},
                      {500000, E9, 1, E9 - 1}, {500000, 999999999, 499999999, 999999998}, {500000, 998244353, 3, 7}}; break;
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
        int shape = seed % 4;
        vector<pair<ll, ll>> fib;
        for (ll f0 = 1, f1 = 2; f0 + f1 <= E9;) { ll f2 = f0 + f1; f0 = f1, f1 = f2; fib.push_back({f1, f0}); }
        for (int i = 0; i < 100000; ++i) {
            ll n, m, a, b;
            if (shape == 0) { n = rnd(1, E9), m = rnd(1, E9), a = rnd(0, m - 1), b = rnd(0, m - 1); }
            else if (shape == 1) { n = E9, m = E9, a = m - 1, b = m - 1; }
            else if (shape == 2) { auto p = fib[rnd(fib.size() - 10, fib.size() - 1)]; n = rnd(E9 / 2, E9), m = p.first, a = p.second, b = rnd(0, m - 1); }
            else { n = rnd(1, E9), m = rnd(0, 1) ? rnd(1, 10) : rnd(1, E9); a = rnd(0, 1) ? min(1LL, m - 1) : rnd(0, m - 1); b = rnd(0, m - 1); }
            qs.push_back({n, m, a, b});
        }
    } else {
        int t = rnd(1, 10);
        ll mmax = seed % 3 == 0 ? 6 : 40;
        for (int i = 0; i < t; ++i) {
            ll m = rnd(1, mmax);
            qs.push_back({rnd(1, 30), m, rnd(0, m - 1), rnd(0, m - 1)});
        }
    }
    print(qs);
    return 0;
}
