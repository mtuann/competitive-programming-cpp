// Problem: Gcd Convolution
// Judge: Library Checker
// Source URL: https://judge.yosupo.jp/problem/gcd_convolution
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/dirichlet-prefix-sums/gcdconvolution/
// Idea: with A[d] = sum_{d | i} a[i] (zeta transform over multiples), the pairs with d | gcd(i, j)
// give A[d] * B[d]; a Mobius transform over multiples turns "d divides the gcd" back into
// "the gcd is exactly d". Both transforms cost O(n log log n): one pass per prime.

#include <cstdio>
#include <vector>

using namespace std;

const long long MOD = 998244353LL;

// 2 * 10^6 numbers in and 10^6 out: cin / cout with the usual unsync trick is about four times
// slower than reading the raw bytes, so the input is parsed from one fread buffer.
static char buf_in[1 << 16];
static size_t buf_pos = 0, buf_len = 0;

int read_char() {
    if (buf_pos == buf_len) {
        buf_len = fread(buf_in, 1, sizeof(buf_in), stdin);
        buf_pos = 0;
        if (buf_len == 0) return -1;
    }
    return buf_in[buf_pos++];
}

long long read_int() {
    int c = read_char();
    while (c == ' ' || c == '\n' || c == '\r') c = read_char();
    long long value = 0;
    while (c >= '0' && c <= '9') {
        value = value * 10 + (c - '0');
        c = read_char();
    }
    return value;
}

vector<int> primes_up_to(int n) {
    vector<char> composite(n + 1, 0);
    vector<int> primes;
    for (int i = 2; i <= n; ++i) {
        if (!composite[i]) {
            primes.push_back(i);
            for (long long j = (long long)i * i; j <= n; j += i) {
                composite[j] = 1;
            }
        }
    }
    return primes;
}

int main() {
    int n = (int)read_int();
    vector<long long> a(n + 1, 0), b(n + 1, 0);
    for (int i = 1; i <= n; ++i) {
        a[i] = read_int();
    }
    for (int i = 1; i <= n; ++i) {
        b[i] = read_int();
    }

    vector<int> primes = primes_up_to(n);
    for (int p : primes) {
        for (int i = n / p; i >= 1; --i) {
            a[i] = (a[i] + a[i * p]) % MOD;
            b[i] = (b[i] + b[i * p]) % MOD;
        }
    }
    for (int i = 1; i <= n; ++i) {
        a[i] = a[i] * b[i] % MOD;
    }
    for (int p : primes) {
        for (int i = 1; (long long)i * p <= n; ++i) {
            a[i] = (a[i] - a[i * p] + MOD) % MOD;
        }
    }

    for (int k = 1; k <= n; ++k) {
        printf("%lld%c", a[k], k == n ? '\n' : ' ');
    }
    return 0;
}
