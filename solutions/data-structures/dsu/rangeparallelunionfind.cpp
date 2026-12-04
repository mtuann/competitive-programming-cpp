// Problem: Range Parallel Unionfind
// Judge: Library Checker
// Source URL: https://judge.yosupo.jp/problem/range_parallel_unionfind
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/dsu/
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/dsu/rangeparallelunionfind/
// Idea: one DSU per power of two. In level k, element i stands for the block [i, i + 2^k); uniting i and j there
// means "the blocks are equal position by position". A query covers [a, a + k) with two blocks of length 2^lg(k);
// a union that succeeds at level k is pushed into the two halves at level k - 1, a union that fails stops,
// because the same pair was already pushed down. At level 0 the callback merges the real components.
// X = sum of x_i x_j over pairs in one component: a merge of components with sums S1, S2 adds S1 * S2.
// Indices: the judge numbers vertices 0..N-1; the structure uses positions 1..N, so a and b are shifted by +1.

#include <cstdio>
#include <utility>
#include <vector>

using namespace std;

struct RangeParallelDSU {
    int n;
    vector<vector<int>> lab;  // lab[k][i] < 0: i is a root of a set with -lab[k][i] blocks; else the parent

    explicit RangeParallelDSU(int n_) : n(n_) {
        for (int k = 0; (1 << k) <= n; ++k) lab.emplace_back(n - (1 << k) + 2, -1);  // starts 1..n - 2^k + 1
    }

    int find(int k, int x) {
        vector<int> &p = lab[k];
        while (p[x] >= 0) {
            if (p[p[x]] >= 0) p[x] = p[p[x]];  // path halving
            x = p[x];
        }
        return x;
    }

    // unites a and b in level k by size; returns {kept root, absorbed root} or {-1, -1} if already one set
    pair<int, int> unite(int k, int a, int b) {
        a = find(k, a), b = find(k, b);
        if (a == b) return {-1, -1};
        if (lab[k][a] > lab[k][b]) swap(a, b);
        lab[k][a] += lab[k][b];
        lab[k][b] = a;
        return {a, b};
    }

    template <class F>
    void unite_level(int k, int a, int b, F &on_merge) {
        auto [kept, absorbed] = unite(k, a, b);
        if (kept < 0) return;                       // this pair of blocks was already pushed down
        if (k == 0) { on_merge(kept, absorbed); return; }
        int h = 1 << (k - 1);
        unite_level(k - 1, a, b, on_merge);         // left halves
        unite_level(k - 1, a + h, b + h, on_merge); // right halves
    }

    // a + i ~ b + i for i = 0..len-1 (positions 1..n)
    template <class F>
    void unite_ranges(int a, int b, int len, F &on_merge) {
        if (len == 0) return;
        int k = 31 - __builtin_clz(len);            // 2^k <= len < 2^(k+1): two blocks cover the range
        unite_level(k, a, b, on_merge);
        unite_level(k, a + len - (1 << k), b + len - (1 << k), on_merge);
    }
};

int main() {
    const unsigned long long MOD = 998244353;
    int n, q;
    if (scanf("%d %d", &n, &q) != 2) return 0;
    vector<unsigned long long> sum(n + 1);
    for (int i = 1; i <= n; ++i) scanf("%llu", &sum[i]);
    RangeParallelDSU dsu(n);
    unsigned long long X = 0;
    auto on_merge = [&](int kept, int absorbed) {
        X = (X + sum[kept] * sum[absorbed]) % MOD;
        sum[kept] = (sum[kept] + sum[absorbed]) % MOD;
    };
    while (q--) {
        int k, a, b;
        scanf("%d %d %d", &k, &a, &b);
        dsu.unite_ranges(a + 1, b + 1, k, on_merge);
        printf("%llu\n", X);
    }
    return 0;
}
