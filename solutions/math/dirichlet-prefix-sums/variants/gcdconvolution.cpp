// Problem: Gcd Convolution  (variant: harmonic loops over multiples, no prime sieve)
// Judge: Library Checker
// Source URL: https://judge.yosupo.jp/problem/gcd_convolution
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/dirichlet-prefix-sums/gcdconvolution/
// Idea: the same identity A[d] * B[d] = sum_{d | k} c[k] with A[d] = sum_{d | i} a[i], but each transform is
// computed directly: for every d, walk its multiples d, 2d, 3d, ... Then c[d] = A[d] B[d] - sum_{k = 2d, 3d, ...} c[k],
// for d from n down to 1 (the larger multiples are already exact). n/1 + n/2 + ... + n/n = O(n log n) steps,
// about 1.4 * 10^7 per pass at n = 10^6: slower than the per-prime passes, but no sieve and no loop direction to get wrong.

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

int main() {
    int n = (int)read_int();
    vector<long long> a(n + 1, 0), b(n + 1, 0);
    for (int i = 1; i <= n; ++i) {
        a[i] = read_int();
    }
    for (int i = 1; i <= n; ++i) {
        b[i] = read_int();
    }

    vector<long long> c(n + 1, 0);
    for (int d = 1; d <= n; ++d) {  // zeta over multiples: A[d], B[d]
        long long sa = 0, sb = 0;
        for (int k = d; k <= n; k += d) sa += a[k], sb += b[k];
        c[d] = (sa % MOD) * (sb % MOD) % MOD;  // sum of c[k] over the multiples k of d
    }
    for (int d = n; d >= 1; --d) {  // Mobius over multiples, largest d first
        long long s = 0;
        for (int k = 2 * d; k <= n; k += d) s += c[k];
        c[d] = ((c[d] - s % MOD) % MOD + MOD) % MOD;
    }
    a = c;

    for (int k = 1; k <= n; ++k) {
        printf("%lld%c", a[k], k == n ? '\n' : ' ');
    }
    return 0;
}
