// Library Checker - Primality Test
// https://judge.yosupo.jp/problem/primality_test
// Q <= 1e5 queries, 1 <= N <= 1e18: print Yes if N is prime, else No.
// Deterministic Miller-Rabin with the 12 prime bases 2..37 (enough below 3.18e23), __int128 products.
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/primality-testing/

#include <cstdio>
#include <initializer_list>

using u64 = unsigned long long;
using u128 = unsigned __int128;

u64 mul_mod(u64 a, u64 b, u64 m) {
    return (u64)((u128)a * b % m);
}

u64 pow_mod(u64 a, u64 e, u64 m) {
    u64 result = 1 % m;
    a %= m;
    while (e > 0) {
        if (e & 1) result = mul_mod(result, a, m);
        a = mul_mod(a, a, m);
        e >>= 1;
    }
    return result;
}

bool is_composite_witness(u64 n, u64 a, u64 d, int s) {
    u64 x = pow_mod(a, d, n);
    if (x == 1 || x == n - 1) return false;
    for (int r = 1; r < s; ++r) {
        x = mul_mod(x, x, n);
        if (x == n - 1) return false;
    }
    return true;
}

bool is_prime(u64 n) {
    if (n < 2) return false;
    if (n % 2 == 0) return n == 2;
    u64 d = n - 1;
    int s = 0;
    while ((d & 1) == 0) {
        d >>= 1;
        ++s;
    }
    for (u64 a : {2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37}) {
        if (n == a) return true;
        if (is_composite_witness(n, a, d, s)) return false;
    }
    return true;
}

int main() {
    int q;
    if (scanf("%d", &q) != 1) return 0;
    while (q--) {
        u64 n;
        scanf("%llu", &n);
        puts(is_prime(n) ? "Yes" : "No");
    }
    return 0;
}
