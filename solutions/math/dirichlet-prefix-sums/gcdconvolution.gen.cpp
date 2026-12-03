// Test generator for Library Checker Gcd Convolution: N, then a_1..a_N, then b_1..b_N
// (1 <= N <= 10^6, 0 <= a_i, b_i < 998244353).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  N <= 60 with random values (the O(N^2) brute force runs easily)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = 10^6 (or a prime / prime square near it), by seed % 4: random values; all ones;
//          only a[N] and b[N] nonzero; values equal to MOD - 1 (the largest residues)
// Edge cases (all small enough for the O(N^2) brute force):
//   1. the statement sample: N = 6, a = 1..6, b = 6..5..1
//   2. N = 1 (the only pair is gcd(1, 1) = 1)
//   3. N = 2
//   4. all values zero (N = 10): every c_k is 0
//   5. all values MOD - 1 (N = 30): the largest residues, products near MOD^2
//   6. N = 100, all ones: c_k counts the pairs with gcd exactly k
//   7. N = 997 (a prime): only the multiples of 997 are 997 itself
//   8. N = 1024 (a power of two)
//   9. N = 1000, a_i nonzero only on primes
//  10. N = 999, a = b = i (values grow with the index)
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>

using namespace std;

typedef long long ll;

const ll MOD = 998244353LL;

mt19937_64 rng;

ll rnd(ll lo, ll hi) { return lo + (ll)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<ll>& a, const vector<ll>& b) {
    int n = (int)a.size();
    printf("%d\n", n);
    for (int i = 0; i < n; ++i) printf("%lld%c", a[i], i + 1 == n ? '\n' : ' ');
    for (int i = 0; i < n; ++i) printf("%lld%c", b[i], i + 1 == n ? '\n' : ' ');
}

bool is_prime(int n) {
    if (n < 2) return false;
    for (int d = 2; (ll)d * d <= n; ++d)
        if (n % d == 0) return false;
    return true;
}

bool edge(int c) {
    vector<ll> a, b;
    int n;
    switch (c) {
        case 1:
            a = {1, 2, 3, 4, 5, 6};
            b = {6, 5, 4, 3, 2, 1};
            break;
        case 2:
            a = {123456};
            b = {654321};
            break;
        case 3:
            a = {MOD - 1, 1};
            b = {2, MOD - 2};
            break;
        case 4:
            a.assign(10, 0);
            b.assign(10, 0);
            break;
        case 5:
            a.assign(30, MOD - 1);
            b.assign(30, MOD - 1);
            break;
        case 6:
            a.assign(100, 1);
            b.assign(100, 1);
            break;
        case 7:
            n = 997;
            a.assign(n, 0);
            b.assign(n, 0);
            for (int i = 0; i < n; ++i) {
                a[i] = (i + 1) % MOD;
                b[i] = (n - i) % MOD;
            }
            break;
        case 8:
            n = 1024;
            a.assign(n, 1);
            b.assign(n, 0);
            for (int i = 0; i < n; ++i) b[i] = (i % 2 == 0) ? 1 : 0;
            break;
        case 9:
            n = 1000;
            a.assign(n, 0);
            b.assign(n, 1);
            for (int i = 0; i < n; ++i)
                if (is_prime(i + 1)) a[i] = i + 1;
            break;
        case 10:
            n = 999;
            a.assign(n, 0);
            b.assign(n, 0);
            for (int i = 0; i < n; ++i) a[i] = b[i] = i + 1;
            break;
        default:
            return false;
    }
    print(a, b);
    return true;
}

int main(int argc, char** argv) {
    ll seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed((unsigned long long)seed);

    if (mode == "edge") return edge((int)seed) ? 0 : 3;

    vector<ll> a, b;
    if (mode == "max") {
        int shape = (int)(seed % 4);
        int n = 1000000;
        if (shape == 1) n = 999983;        // a prime
        if (shape == 2) n = 999966;        // 999966 = 2 * 3 * 166661, many divisors in range
        a.assign(n, 0);
        b.assign(n, 0);
        for (int i = 0; i < n; ++i) {
            if (shape == 1) {
                a[i] = b[i] = 1;
            } else if (shape == 2) {
                a[i] = b[i] = (i + 1 == n) ? MOD - 1 : 0;
            } else if (shape == 3) {
                a[i] = b[i] = MOD - 1;
            } else {
                a[i] = rnd(0, MOD - 1);
                b[i] = rnd(0, MOD - 1);
            }
        }
    } else {
        int n = (int)rnd(1, 60);
        a.assign(n, 0);
        b.assign(n, 0);
        for (int i = 0; i < n; ++i) {
            a[i] = rnd(0, MOD - 1);
            b[i] = rnd(0, MOD - 1);
        }
    }
    print(a, b);
    return 0;
}
