// Problem: Binomial Coefficient (Prime Mod)
// Judge: Library Checker
// Source URL: https://judge.yosupo.jp/problem/binomial_coefficient_prime_mod
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/lucas-theorem/binomialcoefficientprimemod/
// Limits: T <= 10^6 cases, one prime m <= 2^30, 0 <= n, k < min(m, 10^7); k > n gives 0. TL 10 s.
// Idea: n < m, so no factorial up to n is divisible by m: plain factorial and inverse-factorial tables up to
//       max n answer each case in O(1). Lucas is NOT needed here (it is the tool when n >= m).

#include <cstdint>
#include <cstdio>
#include <vector>

using namespace std;
typedef unsigned long long u64;

u64 pow_mod(u64 a, u64 e, u64 m) {
    u64 r = 1 % m;
    for (a %= m; e > 0; e >>= 1, a = a * a % m)
        if (e & 1) r = r * a % m;
    return r;
}

int main() {
    int t;
    u64 m;
    if (scanf("%d %llu", &t, &m) != 2) return 0;
    vector<uint32_t> ns(t), ks(t);
    uint32_t max_n = 0;
    for (int i = 0; i < t; ++i) {
        scanf("%u %u", &ns[i], &ks[i]);
        if (ns[i] > max_n) max_n = ns[i];
    }
    // m < 2^30, so every residue fits in 32 bits and every product of two residues in 64 bits
    vector<uint32_t> fact(max_n + 1), inv_fact(max_n + 1);
    fact[0] = 1 % m;
    for (u64 i = 1; i <= max_n; ++i) fact[i] = (uint32_t)(fact[i - 1] * i % m);
    inv_fact[max_n] = (uint32_t)pow_mod(fact[max_n], m - 2, m);  // Fermat: m is prime and fact[max_n] != 0
    for (u64 i = max_n; i > 0; --i) inv_fact[i - 1] = (uint32_t)(inv_fact[i] * i % m);

    vector<char> out;
    out.reserve((size_t)t * 11);
    char buf[16];
    for (int i = 0; i < t; ++i) {
        u64 n = ns[i], k = ks[i], r = 0;
        if (k <= n) r = (u64)fact[n] * inv_fact[k] % m * inv_fact[n - k] % m;
        int len = 0;
        do buf[len++] = char('0' + r % 10), r /= 10; while (r > 0);
        while (len > 0) out.push_back(buf[--len]);
        out.push_back('\n');
    }
    fwrite(out.data(), 1, out.size(), stdout);
    return 0;
}
