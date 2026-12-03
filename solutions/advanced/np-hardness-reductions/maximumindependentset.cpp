// Problem: Maximum Independent Set
// Judge: Library Checker
// Source URL: https://judge.yosupo.jp/problem/maximum_independent_set
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/advanced/np-hardness-reductions/maximumindependentset/
//
// NP-hard in general, so no polynomial algorithm is expected; n <= 40 allows an exponential one. Branch on a
// vertex v: either v is in the set (delete v and its neighbours) or not (delete v). Vertices of degree <= 1
// are taken without branching (some maximum set contains them), and a branch stops when even taking every
// remaining vertex cannot beat the best set found. Branching on a vertex of degree >= 3 gives
// T(n) <= T(n-1) + T(n-4), about 1.381^n = 4e5 leaves for n = 40. Vertices are 0-based as in the statement.

#include <cstdio>
#include <vector>

using namespace std;

using u64 = unsigned long long;

int n, m;
vector<u64> adj;
u64 best = 0;

void rec(u64 cand, u64 chosen) {
    for (bool changed = true; changed;) {
        changed = false;
        for (u64 c = cand; c; c &= c - 1) {
            int v = __builtin_ctzll(c);
            if (__builtin_popcountll(adj[v] & cand) <= 1) {   // degree 0 or 1: take v
                chosen |= 1ULL << v;
                cand &= ~(adj[v] | 1ULL << v);
                changed = true;
                break;
            }
        }
    }
    if (__builtin_popcountll(chosen) + __builtin_popcountll(cand) <= __builtin_popcountll(best)) return;
    if (!cand) {
        best = chosen;
        return;
    }
    int v = -1, deg = -1;
    for (u64 c = cand; c; c &= c - 1) {
        int u = __builtin_ctzll(c), d = __builtin_popcountll(adj[u] & cand);
        if (d > deg) v = u, deg = d;
    }
    rec(cand & ~(adj[v] | 1ULL << v), chosen | 1ULL << v);   // v in the set
    rec(cand & ~(1ULL << v), chosen);                         // v not in the set
}

int main() {
    if (scanf("%d %d", &n, &m) != 2) return 0;
    adj.assign(n, 0);
    for (int i = 0; i < m; ++i) {
        int u, v;
        scanf("%d %d", &u, &v);
        adj[u] |= 1ULL << v, adj[v] |= 1ULL << u;
    }
    rec((1ULL << n) - 1, 0);
    printf("%d\n", __builtin_popcountll(best));
    bool first = true;
    for (int v = 0; v < n; ++v)
        if (best >> v & 1) printf(first ? "%d" : " %d", v), first = false;
    printf("\n");
    return 0;
}
