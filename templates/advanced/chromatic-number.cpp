// Template: chromatic number by inclusion-exclusion over independent sets (Bjorklund, Husfeldt, Koivisto)
// Signal: "fewest colors / groups / days so that no two conflicting items share one" with n <= 20..24 items;
//         also "can the items be split into k conflict-free groups?" for every k at once.
// Assumes: vertices 0..n-1 with 0 <= n <= 25; adj[v] is the bitmask of v's neighbors in a simple undirected graph
//          (bit u = vertex u, 0-based; adj[v] never contains v). Subsets of vertices are bitmasks 0..2^n - 1.
// Exposes:
//   independent_subset_counts(adj)  i[S] = number of independent sets contained in S (the empty set included)
//   chromatic_number(adj, p)        the smallest k with c_k != 0 (mod p), where
//                                   c_k = sum over S of (-1)^(n - |S|) * i[S]^k
//                                   counts the k-tuples of independent sets whose union is all of V
// Complexity: O(2^n * chi) multiplications mod p, 2^n words of memory (2 arrays of 8 MB at n = 20).
// Main trap: c_k is computed modulo p, and c_k = 0 (mod p) can happen while c_k > 0: the answer can only come
//            out TOO LARGE, never too small. c_chi is a multiple of chi!, so p must exceed n; the default
//            p = 2^61 - 1 makes a miss very unlikely (not impossible). Pass a random large prime if hacks exist.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/advanced/exact-exponential-algorithms/

#include <cstdio>
#include <vector>

using namespace std;

using u64 = unsigned long long;
const u64 M61 = (1ULL << 61) - 1;

u64 mul_mod(u64 a, u64 b, u64 p) {
    __uint128_t c = (__uint128_t)a * b;
    if (p != M61) return (u64)(c % p);
    u64 r = (u64)(c & M61) + (u64)(c >> 61);              // 2^61 = 1 (mod 2^61 - 1)
    return r >= M61 ? r - M61 : r;
}

// i[S] = i[S - v] + i[S - N[v]] for v the lowest vertex of S: independent sets without v, plus those with v
// (v together with any independent set that avoids v and its neighbors).
vector<u64> independent_subset_counts(const vector<u64> &adj) {
    int n = (int)adj.size();
    vector<u64> cnt(1ULL << n);
    cnt[0] = 1;
    for (u64 S = 1; S < cnt.size(); ++S) {
        int v = __builtin_ctzll(S);
        cnt[S] = cnt[S & (S - 1)] + cnt[S & ~adj[v] & ~(1ULL << v)];
    }
    return cnt;
}

int chromatic_number(const vector<u64> &adj, u64 p = M61) {
    int n = (int)adj.size();
    if (n == 0) return 0;
    vector<u64> cnt = independent_subset_counts(adj), pw(cnt.size(), 1);
    for (u64 &c : cnt) c %= p;
    for (int k = 1; k < n; ++k) {
        u64 ck = 0;                                        // c_k mod p
        for (u64 S = 0; S < cnt.size(); ++S) {
            pw[S] = mul_mod(pw[S], cnt[S], p);             // i[S]^k
            u64 term = ((n - __builtin_popcountll(S)) & 1) ? (pw[S] ? p - pw[S] : 0) : pw[S];
            ck += term;                                    // sign (-1)^(n - |S|)
            if (ck >= p) ck -= p;
        }
        if (ck != 0) return k;                             // c_k != 0 proves that k colors suffice
    }
    return n;                                              // n colors always suffice
}

int main() {
    // The 5-cycle 0-1-2-3-4 needs 3 colors; the triangle 0-1-2 plus the isolated vertex 3 needs 3 as well.
    vector<u64> c5(5, 0), tri(4, 0);
    for (int v = 0; v < 5; ++v) c5[v] |= 1ULL << (v + 1) % 5, c5[(v + 1) % 5] |= 1ULL << v;
    for (int u = 0; u < 3; ++u)
        for (int v = 0; v < 3; ++v)
            if (u != v) tri[u] |= 1ULL << v;
    printf("C5: %d colors, triangle + isolated vertex: %d colors\n", chromatic_number(c5), chromatic_number(tri));
    // With p = 3 the same graph gets 4: c_3 = 3! * 7 = 42 is a multiple of 3 (a false "no" for k = 3).
    printf("triangle + isolated vertex with p = 3: %d colors (wrong)\n", chromatic_number(tri, 3));
    return 0;
}
