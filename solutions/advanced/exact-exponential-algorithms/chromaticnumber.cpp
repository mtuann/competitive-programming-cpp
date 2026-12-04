// Library Checker "Chromatic Number" (https://judge.yosupo.jp/problem/chromatic_number).
// Input: N M, then M lines "u v" (0 <= u, v < N, u != v, no repeated edge). Limits: 1 <= N <= 20,
// 0 <= M <= N(N-1)/2, 10 s. Output: the chromatic number of the graph.
// Solution: inclusion-exclusion over independent sets (Bjorklund-Husfeldt-Koivisto): k colors suffice iff
// c_k = sum over S of (-1)^(N - |S|) i(S)^k > 0, where i(S) counts the independent subsets of S. c_k is computed
// modulo 2^61 - 1; a residue != 0 proves c_k > 0, so the answer can only be too large, and only if 2^61 - 1
// divides c_chi. O(2^N * chi) multiplications, 16 MB.
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/advanced/exact-exponential-algorithms/

#include <cstdio>
#include <vector>

using namespace std;

using u64 = unsigned long long;
const u64 M61 = (1ULL << 61) - 1;

u64 mul_mod(u64 a, u64 b) {
    __uint128_t c = (__uint128_t)a * b;
    u64 r = (u64)(c & M61) + (u64)(c >> 61);
    return r >= M61 ? r - M61 : r;
}

int main() {
    int n, m;
    if (scanf("%d %d", &n, &m) != 2) return 0;
    vector<u64> adj(n, 0);
    for (int i = 0; i < m; ++i) {
        int u, v;
        scanf("%d %d", &u, &v);
        adj[u] |= 1ULL << v, adj[v] |= 1ULL << u;
    }
    size_t full = (size_t)1 << n;
    vector<u64> cnt(full), pw(full, 1);
    cnt[0] = 1;
    for (size_t S = 1; S < full; ++S) {                  // i(S) = i(S - v) + i(S - N[v]), v = lowest vertex of S
        int v = __builtin_ctzll(S);
        cnt[S] = cnt[S & (S - 1)] + cnt[S & ~adj[v] & ~(1ULL << v)];
    }
    int answer = n;
    for (int k = 1; k < n; ++k) {
        u64 ck = 0;
        for (size_t S = 0; S < full; ++S) {
            pw[S] = mul_mod(pw[S], cnt[S]);              // i(S)^k mod p
            u64 term = ((n - __builtin_popcountll(S)) & 1) ? (pw[S] ? M61 - pw[S] : 0) : pw[S];
            ck += term;
            if (ck >= M61) ck -= M61;
        }
        if (ck != 0) {
            answer = k;
            break;
        }
    }
    printf("%d\n", answer);
    return 0;
}
