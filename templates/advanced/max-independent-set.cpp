// Template: exact maximum independent set by branching, and the classic reductions around it
// Signal: an NP-hard graph problem with n <= 40..60: independent set, clique (complement graph), vertex cover
//         (complement set), or a problem that reduces to one of them (3-SAT -> independent set below).
// Assumes: vertices 0..n-1 with n <= 64; adj[v] is the bitmask of v's neighbours (simple undirected graph:
//          adj[v] never contains v, and u in adj[v] iff v in adj[u]).
// Exposes:
//   max_independent_set(adj)   bitmask of a maximum independent set
//   max_clique(adj)            bitmask of a maximum clique   = MIS of the complement graph
//   min_vertex_cover(adj)      bitmask of a minimum vertex cover = all vertices minus an MIS
//   sat3_to_graph(clauses, m)  the 3-SAT -> independent set reduction: vertex 3j + k is literal k of clause j;
//                              the formula is satisfiable iff the graph has an independent set of size m
// Complexity: O(1.381^n * n^2) worst case for the branching (T(n) <= T(n-1) + T(n-4) once every vertex has
//             degree >= 2 and we branch on degree >= 3); far less with the bound on random graphs. O(n) memory.
// Main trap: the degree <= 1 rule takes v and deletes its neighbour; deleting v instead loses optimality.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/advanced/np-hardness-reductions/

#include <array>
#include <cstdio>
#include <vector>

using namespace std;

using u64 = unsigned long long;

struct MisSolver {
    const vector<u64> &adj;
    u64 best = 0;
    long long calls = 0;
    explicit MisSolver(const vector<u64> &a) : adj(a) {}

    void rec(u64 cand, u64 chosen) {
        ++calls;
        for (bool changed = true; changed;) {          // a vertex of degree <= 1 is in some maximum set
            changed = false;
            for (u64 c = cand; c; c &= c - 1) {
                int v = __builtin_ctzll(c);
                if (__builtin_popcountll(adj[v] & cand) <= 1) {
                    chosen |= 1ULL << v;
                    cand &= ~(adj[v] | 1ULL << v);
                    changed = true;
                    break;
                }
            }
        }
        if (__builtin_popcountll(chosen) + __builtin_popcountll(cand) <= __builtin_popcountll(best)) return;
        if (!cand) {
            best = chosen;                               // strictly better, by the bound above
            return;
        }
        int v = -1, deg = -1;                            // branch on a vertex of maximum degree (>= 2)
        for (u64 c = cand; c; c &= c - 1) {
            int u = __builtin_ctzll(c), d = __builtin_popcountll(adj[u] & cand);
            if (d > deg) v = u, deg = d;
        }
        rec(cand & ~(adj[v] | 1ULL << v), chosen | 1ULL << v);   // take v: drop its neighbours
        rec(cand & ~(1ULL << v), chosen);                         // skip v
    }
};

u64 max_independent_set(const vector<u64> &adj) {
    int n = (int)adj.size();
    MisSolver s(adj);
    s.rec(n == 64 ? ~0ULL : (1ULL << n) - 1, 0);
    return s.best;
}

u64 max_clique(const vector<u64> &adj) {
    int n = (int)adj.size();
    u64 all = n == 64 ? ~0ULL : (1ULL << n) - 1;
    vector<u64> comp(n);
    for (int v = 0; v < n; ++v) comp[v] = all & ~adj[v] & ~(1ULL << v);   // the complement graph
    return max_independent_set(comp);
}

u64 min_vertex_cover(const vector<u64> &adj) {
    int n = (int)adj.size();
    u64 all = n == 64 ? ~0ULL : (1ULL << n) - 1;
    return all & ~max_independent_set(adj);
}

// Literals: +i is x_i, -i is (not x_i), variables 1..; clauses.size() * 3 <= 64.
vector<u64> sat3_to_graph(const vector<array<int, 3>> &clauses) {
    int m = (int)clauses.size(), n = 3 * m;
    vector<u64> adj(n, 0);
    auto edge = [&](int a, int b) { adj[a] |= 1ULL << b, adj[b] |= 1ULL << a; };
    for (int j = 0; j < m; ++j) edge(3 * j, 3 * j + 1), edge(3 * j + 1, 3 * j + 2), edge(3 * j, 3 * j + 2);  // a triangle
    for (int a = 0; a < n; ++a)
        for (int b = a + 1; b < n; ++b)
            if (clauses[a / 3][a % 3] == -clauses[b / 3][b % 3]) edge(a, b);   // x and not x conflict
    return adj;
}

int main() {
    // The 5-cycle 0-1-2-3-4 plus the chord 0-2: MIS size 2 (e.g. {1, 3}), clique {0, 1, 2}, cover {0, 2, 3}.
    vector<u64> adj(5, 0);
    int edges[6][2] = {{0, 1}, {1, 2}, {2, 3}, {3, 4}, {4, 0}, {0, 2}};
    for (auto &e : edges) adj[e[0]] |= 1ULL << e[1], adj[e[1]] |= 1ULL << e[0];
    printf("MIS size %d, clique size %d, vertex cover size %d\n", __builtin_popcountll(max_independent_set(adj)),
           __builtin_popcountll(max_clique(adj)), __builtin_popcountll(min_vertex_cover(adj)));
    vector<array<int, 3>> f = {{{1, 2, -3}}, {{-1, 2, 3}}, {{1, -2, -3}}};
    printf("3-SAT formula with 3 clauses -> graph MIS %d (satisfiable iff 3)\n", __builtin_popcountll(max_independent_set(sat3_to_graph(f))));
    return 0;
}
