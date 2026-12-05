// Stress test: ParityDSU (random add / snapshot / rollback against a BFS 2-coloring of the edges kept so far) and
// joker_last (the whole array last[1..m] against a brute force that 2-colors the graph outside [l, r] for every pair),
// on random small graphs (sparse, dense, bipartite with a few odd edges), plus the statement sample and the
// monotonicity of last[].
#define main template_demo_main
#include "dsu-rollback-monotone-dc.cpp"
#undef main

#include <cassert>
#include <queue>
#include <random>

static mt19937_64 rng(20261204);

static bool bipartite(int n, const vector<pair<int, int>>& edges) {
    vector<vector<int>> g(n + 1);
    for (auto [u, v] : edges) g[u].push_back(v), g[v].push_back(u);
    vector<int> col(n + 1, -1);
    for (int s = 1; s <= n; ++s) {
        if (col[s] != -1) continue;
        col[s] = 0;
        queue<int> qu;
        qu.push(s);
        while (!qu.empty()) {
            int x = qu.front();
            qu.pop();
            for (int y : g[x]) {
                if (col[y] == -1) col[y] = col[x] ^ 1, qu.push(y);
                else if (col[y] == col[x]) return false;
            }
        }
    }
    return true;
}

static vector<int> brute_last(int n, const vector<int>& eu, const vector<int>& ev) {
    int m = static_cast<int>(eu.size()) - 1;
    vector<int> last(m + 2, m + 1);
    for (int l = 1; l <= m; ++l)
        for (int r = l; r <= m; ++r) {
            vector<pair<int, int>> kept;
            for (int e = 1; e <= m; ++e)
                if (e < l || e > r) kept.push_back({eu[e], ev[e]});
            if (bipartite(n, kept)) {
                last[l] = r;
                break;
            }
        }
    return last;
}

static void random_graph(int n, int m, int mode, vector<int>& eu, vector<int>& ev) {
    eu.assign(m + 1, 0);
    ev.assign(m + 1, 0);
    vector<int> side(n + 1);
    for (int i = 1; i <= n; ++i) side[i] = static_cast<int>(rng() % 2);
    for (int e = 1; e <= m; ++e) {
        int u, v;
        do {
            u = 1 + static_cast<int>(rng() % n);
            v = 1 + static_cast<int>(rng() % n);
            // mode 1: mostly edges across a hidden bipartition, so odd cycles are rare
        } while (u == v || (mode == 1 && side[u] == side[v] && rng() % 8 != 0));
        eu[e] = u, ev[e] = v;
    }
}

int main() {
    // Statement sample (BOI 2020 Joker).
    {
        vector<int> eu = {0, 1, 1, 1, 2, 2, 3, 3, 5}, ev = {0, 3, 5, 6, 5, 6, 4, 5, 6};
        vector<int> last = joker_last(6, eu, ev);
        assert(!(8 < last[4]));  // query 4 8: NO
        assert(7 < last[4]);     // query 4 7: YES
        assert(last == brute_last(6, eu, ev));
    }
    // ParityDSU against a rebuild.
    for (int it = 0; it < 300; ++it) {
        int n = 2 + static_cast<int>(rng() % 8);
        ParityDSU dsu(n);
        vector<pair<int, int>> kept;
        vector<pair<int, int>> snaps;  // (snapshot, kept.size())
        for (int step = 0; step < 60; ++step) {
            int op = static_cast<int>(rng() % 4);
            if (op == 0) {
                snaps.push_back({dsu.snapshot(), static_cast<int>(kept.size())});
            } else if (op == 1 && !snaps.empty()) {
                auto [s, k] = snaps.back();
                snaps.pop_back();
                dsu.rollback(s);
                kept.resize(k);
            } else {
                int u = 1 + static_cast<int>(rng() % n), v = 1 + static_cast<int>(rng() % n);
                if (u == v) continue;
                vector<pair<int, int>> trial = kept;
                trial.push_back({u, v});
                bool ok = bipartite(n, trial);
                assert(dsu.add(u, v) == ok);
                if (ok) kept = trial;
            }
            for (auto [a, b] : kept) {  // the stored colors are a proper 2-coloring of the kept edges
                assert(dsu.find(a).first == dsu.find(b).first);
                assert(dsu.find(a).second != dsu.find(b).second);
            }
        }
    }
    // joker_last against the brute force.
    for (int it = 0; it < 1500; ++it) {
        int n = 2 + static_cast<int>(rng() % 7);
        int m = 1 + static_cast<int>(rng() % 22);
        vector<int> eu, ev;
        random_graph(n, m, static_cast<int>(it % 2), eu, ev);
        vector<int> last = joker_last(n, eu, ev);
        assert(last == brute_last(n, eu, ev));
        for (int l = 1; l < m; ++l) assert(last[l] <= last[l + 1]);  // the monotone boundary
        for (int l = 1; l <= m; ++l) assert(last[l] >= l);
    }
    // A larger run for the recursion and the rollbacks (no brute force; monotone and in range).
    {
        int n = 2000, m = 200000;
        vector<int> eu, ev;
        random_graph(n, m, 1, eu, ev);
        vector<int> last = joker_last(n, eu, ev);
        for (int l = 1; l < m; ++l) assert(last[l] <= last[l + 1] && last[l] >= l);
    }
    printf("dsu-rollback-monotone-dc: all tests passed\n");
    return 0;
}
