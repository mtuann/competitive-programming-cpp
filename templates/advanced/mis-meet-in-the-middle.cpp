// Template: maximum independent set by meet in the middle with an SOS (subset-maximum) DP, O(2^(n/2) n)
// Signal: largest set with no two conflicting items, n <= 40..44, when a predictable running time matters more than
//         the usually faster branching (templates/advanced/max-independent-set.cpp); also maximum clique on the
//         complement graph.
// Assumes: vertices 0..n-1 with n <= 44 (2^(n - n/2) entries per table); adj[v] is the bitmask of v's neighbors in
//          a simple undirected graph (bit u = vertex u, 0-based; adj[v] never contains v).
// Exposes: mis_meet_in_the_middle(adj) -> the bitmask of a maximum independent set.
// Complexity: O(2^(n/2) * n) time; 2^(n - n/2) 32-bit masks + 2^(n/2) 32-bit masks of memory (8 MB at n = 40).
// Main trap: the second half's table must hold the best independent SUBSET of each allowed set (the SOS maximum),
//            not only the allowed set itself, which is rarely independent.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/advanced/exact-exponential-algorithms/

#include <cstdio>
#include <vector>

using namespace std;

using u64 = unsigned long long;

u64 mis_meet_in_the_middle(const vector<u64> &adj) {
    int n = (int)adj.size(), h = n / 2, b = n - h;       // A = vertices 0..h-1, B = vertices h..n-1
    // best[m] = a largest independent subset of m, for every set m of B (masks over b bits).
    vector<unsigned> best(1u << b);
    vector<char> indep(1u << b);
    indep[0] = 1;
    for (unsigned m = 1; m < (1u << b); ++m) {
        int v = __builtin_ctz(m);
        unsigned rest = m & (m - 1);
        indep[m] = indep[rest] && !((adj[h + v] >> h) & rest);
        best[m] = indep[m] ? m : 0;
    }
    for (int i = 0; i < b; ++i)                          // SOS over subsets, "max by size" instead of "+"
        for (unsigned m = 0; m < (1u << b); ++m)
            if ((m >> i & 1) && __builtin_popcount(best[m ^ 1u << i]) > __builtin_popcount(best[m])) best[m] = best[m ^ 1u << i];
    // Every independent set S of A: the allowed part of B is B minus N(S); combine with best[allowed].
    vector<unsigned> blocked(1u << h);                   // N(S) inside B, as b-bit masks
    vector<char> okA(1u << h);
    okA[0] = 1;
    u64 answer = 0;
    int answer_size = -1;
    unsigned allB = (1u << b) - 1;
    for (unsigned s = 0; s < (1u << h); ++s) {
        if (s) {
            int v = __builtin_ctz(s);
            unsigned rest = s & (s - 1);
            okA[s] = okA[rest] && !(adj[v] & rest);
            blocked[s] = blocked[rest] | (unsigned)(adj[v] >> h);
        }
        if (!okA[s]) continue;
        unsigned part = best[allB & ~blocked[s]];
        int size = __builtin_popcount(s) + __builtin_popcount(part);
        if (size > answer_size) answer_size = size, answer = s | (u64)part << h;
    }
    return answer;
}

int main() {
    // The 5-cycle 0-1-2-3-4 plus the chord 0-2: a maximum independent set has size 2; this prints {2, 4}.
    vector<u64> adj(5, 0);
    int edges[6][2] = {{0, 1}, {1, 2}, {2, 3}, {3, 4}, {4, 0}, {0, 2}};
    for (auto &e : edges) adj[e[0]] |= 1ULL << e[1], adj[e[1]] |= 1ULL << e[0];
    u64 s = mis_meet_in_the_middle(adj);
    printf("size %d:", __builtin_popcountll(s));
    for (int v = 0; v < 5; ++v)
        if (s >> v & 1) printf(" %d", v);
    puts("");
    return 0;
}
