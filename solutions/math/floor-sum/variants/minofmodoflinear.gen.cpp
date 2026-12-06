// Test generator for Library Checker Min of Mod of Linear: T, then T lines "N M A B"
// (1 <= T <= 10^5, 1 <= N, M <= 10^9, 0 <= A, B < M); print min_{x<N} (A x + B) mod M.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  T <= 10 cases with N <= 40, M <= 50
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    T = 10^5 cases at the limits; by seed % 3: random; Fibonacci M and A (deep loops, many binary
//          search steps); A = M - 1 and B = M - 1 (the minimum 0 is reached only at x = M - 1)
// Edge cases (each brute-force scan is at most about 2 * 10^6 steps):
//   1. the statement sample, with its last case shrunk to N = M = 2 * 10^6
//   2. N = 1 (the answer is B), M = 1 (the answer is 0), A = 0 (the answer is B)
//   3. the minimum is reached at the last x only: A = M - 1, B = M - 1, N = M; and N = M - 1 (answer 1)
//   4. gcd(A, M) > 1: the residues are B mod g, B mod g + g, ...; the answer is B mod g once N is large
//   5. every (N, M, A, B) with N <= 6, M <= 6, A, B < M
//   6. Fibonacci M and A up to 10^6 with N = 1..30: the minimum drops along the convergents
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
        case 1:
            for (ll n = 1; n <= 10; ++n) qs.push_back({n, 13, 10, 11});
            qs.push_back({100, 13, 10, 11});
            qs.push_back({31415, 92653, 58979, 32384});
            qs.push_back({31415, 9265358, 9793, 2384});
            qs.push_back({2000000, 2000000, 1999999, 1999999});
            break;
        case 2: qs = {{1, E9, 5, E9 - 1}, {1, 7, 3, 4}, {1000, 1, 0, 0}, {1000, E9, 0, 123456789}, {E9, E9, 0, 5}}; break;
        case 3: qs = {{1000000, 1000000, 999999, 999999}, {999999, 1000000, 999999, 999999}, {7, 7, 6, 6}, {6, 7, 6, 6}}; break;
        case 4: qs = {{1000000, E9, 600000000, 123456789}, {3, 12, 8, 7}, {2, 12, 8, 7}, {100, 1000000, 999000, 999999}}; break;
        case 5:
            for (ll n = 1; n <= 6; ++n)
                for (ll m = 1; m <= 6; ++m)
                    for (ll a = 0; a < m; ++a)
                        for (ll b = 0; b < m; ++b) qs.push_back({n, m, a, b});
            break;
        case 6: {
            ll f0 = 1, f1 = 2;
            while (f0 + f1 <= 1000000) { ll f2 = f0 + f1; f0 = f1, f1 = f2; }
            for (ll n = 1; n <= 30; ++n) qs.push_back({n, f1, f0, f1 - 1});
            break;
        }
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
        int shape = seed % 3;
        vector<pair<ll, ll>> fib;
        for (ll f0 = 1, f1 = 2; f0 + f1 <= E9;) { ll f2 = f0 + f1; f0 = f1, f1 = f2; fib.push_back({f1, f0}); }
        for (int i = 0; i < 100000; ++i) {
            ll n, m, a, b;
            if (shape == 0) { n = rnd(1, E9), m = rnd(1, E9), a = rnd(0, m - 1), b = rnd(0, m - 1); }
            else if (shape == 1) { auto p = fib[rnd(fib.size() - 10, fib.size() - 1)]; n = rnd(1, E9), m = p.first, a = p.second, b = rnd(0, m - 1); }
            else { m = rnd(E9 / 2, E9), n = m, a = m - 1, b = m - 1; }
            qs.push_back({n, m, a, b});
        }
    } else {
        int t = rnd(1, 10);
        for (int i = 0; i < t; ++i) {
            ll m = rnd(1, 50);
            qs.push_back({rnd(1, 40), m, rnd(0, m - 1), rnd(0, m - 1)});
        }
    }
    print(qs);
    return 0;
}
