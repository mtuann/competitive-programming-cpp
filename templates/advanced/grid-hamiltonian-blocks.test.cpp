// Stress test: rook_cycle returns a valid cycle exactly when a brute-force bitmask DP finds a Hamiltonian cycle
// (all grids with n * m <= 18) and a valid cycle for every grid up to 40 x 40 with n * m even; block_cycle is a
// king-step cycle through all T x T blocks for T = 2..80; camel_tour gives a checked tour starting at the corner
// for every N = 5, 10, ..., 300 and N = 495, 500, 995, 1000 (all N up to 1000 pass too, ~10 s without
// sanitizers). The checker itself is shown to reject broken tours.
#define main template_demo_main
#include "grid-hamiltonian-blocks.cpp"
#undef main

#include <cassert>

// Is there a Hamiltonian cycle on the n x m grid with the given moves? Held-Karp over subsets containing cell 0.
static bool brute_has_cycle(int n, int m, const vector<Cell> &moves) {
    int V = n * m;
    if (V < 3) return false;
    vector<vector<int>> adj(V);
    for (int v = 0; v < V; ++v)
        for (auto [dr, dc] : moves) {
            int r = v / m + dr, c = v % m + dc;
            if (r >= 0 && r < n && c >= 0 && c < m) adj[v].push_back(r * m + c);
        }
    vector<char> dp((size_t)V << V, 0);  // dp[S * V + v]: a path from 0 through exactly S, ending at v
    dp[(size_t)1 * V + 0] = 1;
    for (int S = 1; S < (1 << V); S += 2)
        for (int v = 0; v < V; ++v)
            if (dp[(size_t)S * V + v])
                for (int u : adj[v])
                    if (!(S >> u & 1)) dp[(size_t)(S | 1 << u) * V + u] = 1;
    int full = (1 << V) - 1;
    for (int v = 1; v < V; ++v)
        if (dp[(size_t)full * V + v])
            for (int u : adj[v])
                if (u == 0) return true;
    return false;
}

int main() {
    // 1. rook grid: construction succeeds exactly when a cycle exists (the parity and width-1 obstacles)
    for (int n = 1; n <= 20; ++n)
        for (int m = 1; n * m <= 18; ++m) {
            vector<Cell> t = rook_cycle(n, m);
            bool exists = brute_has_cycle(n, m, ROOK);
            assert(exists == !t.empty());
            if (!t.empty()) assert(is_tour(t, n, m, ROOK));
            if (n >= 2 && m >= 2) assert(exists == (n * m % 2 == 0));
        }
    for (int n = 1; n <= 40; ++n)
        for (int m = 1; m <= 40; ++m) {
            vector<Cell> t = rook_cycle(n, m);
            assert(t.empty() == (n < 2 || m < 2 || n * m % 2 == 1));
            if (!t.empty()) assert(is_tour(t, n, m, ROOK));
        }
    // 2. knight on a 3 x 4 board: bipartite with an even number of cells, but still no closed tour (a known small
    //    case); parity is a necessary condition only
    assert(!brute_has_cycle(3, 4, {{1, 2}, {2, 1}, {-1, 2}, {-2, 1}, {1, -2}, {2, -1}, {-1, -2}, {-2, -1}}));
    // 3. block cycles with king steps
    const vector<Cell> KING = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}, {1, 1}, {1, -1}, {-1, 1}, {-1, -1}};
    for (int T = 2; T <= 80; ++T) assert(is_tour(block_cycle(T), T, T, KING));
    // 4. camel tours for every allowed N
    vector<int> sizes;
    for (int N = 5; N <= 300; N += 5) sizes.push_back(N);
    sizes.insert(sizes.end(), {495, 500, 995, 1000});
    for (int N : sizes) {
        vector<Cell> t = camel_tour(N);
        assert(!t.empty() && t[0] == Cell(0, 0));
        assert(is_tour(t, N, N, CAMEL));
    }
    // 5. the checker rejects broken tours: swapped cells, a repeated cell, a missing closing move
    {
        vector<Cell> t = camel_tour(10);
        vector<Cell> u = t;
        swap(u[3], u[40]);
        assert(!is_tour(u, 10, 10, CAMEL));
        u = t;
        u[7] = u[8];
        assert(!is_tour(u, 10, 10, CAMEL));
        u = t;
        rotate(u.begin() + 1, u.begin() + 2, u.end());  // move the second cell to the end
        assert(!is_tour(u, 10, 10, CAMEL));
        assert(!is_tour(rook_cycle(4, 4), 4, 4, CAMEL));
    }
    puts("grid-hamiltonian-blocks: all checks passed");
    return 0;
}
