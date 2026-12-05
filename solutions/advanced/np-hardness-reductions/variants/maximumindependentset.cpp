// Problem: Maximum Independent Set
// Judge: Library Checker
// Source URL: https://judge.yosupo.jp/problem/maximum_independent_set
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/advanced/np-hardness-reductions/maximumindependentset/
//
// Meet in the middle. Split the vertices into A = {0..h-1} and B = {h..n-1}, h = n / 2. An independent set is an
// independent S in A plus an independent T in B with no edge between them, i.e. T inside B minus the neighbors of S.
// For every mask of B, sub[mask] = a largest independent subset of mask (a DP over subsets: mask itself if it is
// independent, otherwise the best of sub[mask minus one vertex] over the vertices of mask). Then enumerate the
// independent S in A and combine with sub[B \ N(S)]. O(2^(n/2) * n) time, O(2^(n/2)) memory (about 10 MB at n = 40). Vertices are 0-based.

#include <cstdio>
#include <vector>

using namespace std;

using u64 = unsigned long long;

int main() {
    int n, m;
    if (scanf("%d %d", &n, &m) != 2) return 0;
    vector<u64> adj(n, 0);
    for (int i = 0; i < m; ++i) {
        int u, v;
        scanf("%d %d", &u, &v);
        adj[u] |= 1ULL << v, adj[v] |= 1ULL << u;
    }
    int h = n / 2, nb = n - h;  // A = [0, h), B = [h, n), bit j of a B-mask is vertex h + j
    vector<unsigned> adjB(nb);
    for (int j = 0; j < nb; ++j) adjB[j] = (unsigned)(adj[h + j] >> h);

    // sub[mask]: a largest independent subset of the B-vertices in mask.
    vector<unsigned> sub(size_t(1) << nb, 0);
    vector<char> ind(size_t(1) << nb, 1);  // ind[mask]: mask itself is independent
    for (unsigned mask = 1; mask < (1u << nb); ++mask) {
        int low = __builtin_ctz(mask);
        unsigned rest = mask & (mask - 1);
        ind[mask] = ind[rest] && !(adjB[low] & rest);
        if (ind[mask]) { sub[mask] = mask; continue; }
        unsigned best = 0;
        for (unsigned c = mask; c; c &= c - 1) {
            unsigned cand = sub[mask ^ (c & -c)];
            if (__builtin_popcount(cand) > __builtin_popcount(best)) best = cand;
        }
        sub[mask] = best;
    }

    // Enumerate independent S in A by the same lowest-bit recurrence; blocked[S] = B-neighbors of S.
    unsigned fullB = nb == 32 ? ~0u : (1u << nb) - 1;
    vector<char> indA(size_t(1) << h, 1);
    vector<unsigned> blocked(size_t(1) << h, 0);
    u64 bestA = 0;
    unsigned bestB = sub[fullB];
    int bestSize = __builtin_popcount(bestB);
    for (unsigned s = 1; s < (1u << h); ++s) {
        int low = __builtin_ctz(s);
        unsigned rest = s & (s - 1);
        indA[s] = indA[rest] && !((adj[low] & ((1ULL << h) - 1)) & rest);
        if (!indA[s]) continue;
        blocked[s] = blocked[rest] | (unsigned)(adj[low] >> h);
        unsigned t = sub[fullB & ~blocked[s]];
        int size = __builtin_popcount(s) + __builtin_popcount(t);
        if (size > bestSize) bestSize = size, bestA = s, bestB = t;
    }

    printf("%d\n", bestSize);
    bool first = true;
    for (int v = 0; v < n; ++v) {
        bool in = v < h ? (bestA >> v & 1) : (bestB >> (v - h) & 1);
        if (in) printf(first ? "%d" : " %d", v), first = false;
    }
    printf("\n");
    return 0;
}
