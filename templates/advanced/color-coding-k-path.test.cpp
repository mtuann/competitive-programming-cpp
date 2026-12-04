// Stress test for color-coding-k-path.cpp on small random graphs (n <= 8, k <= 5):
//  1. colorful_path with a random fixed coloring: it finds a path exactly when a brute-force DFS finds a path of k
//     vertices with k distinct colors; a returned path has k distinct colors and consecutive vertices adjacent;
//  2. k_path with e^k ln(10^6) trials: a returned path is a simple path of k vertices (always), and it finds one
//     whenever the brute force says one exists (fails with probability < 1e-6 per instance; the seed is fixed);
//  3. the probability k!/k^k > e^{-k} for k = 1..12, and the worked example's numbers 3!/3^3 = 6/27.
#define main template_demo_main
#include "color-coding-k-path.cpp"
#undef main

#include <cassert>

mt19937_64 trng(20261203);
int rnd(int lo, int hi) { return lo + (int)(trng() % (unsigned long long)(hi - lo + 1)); }

int n, k;
vector<vector<int>> adj;
vector<int> col;
bool dfs(int v, int len, vector<char>& used, unsigned cmask, bool need_colorful) {
    if (len == k) return true;
    for (int w : adj[v]) {
        if (used[w]) continue;
        if (need_colorful && (cmask >> col[w] & 1)) continue;
        used[w] = 1;
        bool ok = dfs(w, len + 1, used, cmask | 1u << col[w], need_colorful);
        used[w] = 0;
        if (ok) return true;
    }
    return false;
}
bool brute(bool need_colorful) {
    for (int s = 1; s <= n; ++s) {
        vector<char> used(n + 1, 0);
        used[s] = 1;
        if (dfs(s, 1, used, 1u << col[s], need_colorful)) return true;
    }
    return false;
}
bool adjacent(int a, int b) {
    for (int w : adj[a])
        if (w == b) return true;
    return false;
}
void check_path(const vector<int>& p, bool colorful) {
    assert((int)p.size() == k);
    vector<char> seen(n + 1, 0);
    unsigned cm = 0;
    for (size_t i = 0; i < p.size(); ++i) {
        assert(1 <= p[i] && p[i] <= n && !seen[p[i]]);
        seen[p[i]] = 1;
        if (colorful) {
            assert(!(cm >> col[p[i]] & 1));
            cm |= 1u << col[p[i]];
        }
        if (i) assert(adjacent(p[i - 1], p[i]));
    }
}

int main() {
    for (int kk = 1; kk <= 12; ++kk) {
        double p = 1;
        for (int i = 1; i <= kk; ++i) p *= (double)i / kk;
        assert(p > exp(-(double)kk));
    }
    assert(fabs(6.0 / 27 - 2.0 / 9) < 1e-12);
    for (int it = 0; it < 3000; ++it) {
        n = rnd(1, 8), k = rnd(1, 5);
        int m = rnd(0, 12);
        adj.assign(n + 1, {});
        for (int i = 0; i < m; ++i) {
            int u = rnd(1, n), v = rnd(1, n);
            if (u != v) adj[u].push_back(v), adj[v].push_back(u);
        }
        col.assign(n + 1, 0);
        for (int v = 1; v <= n; ++v) col[v] = rnd(0, k - 1);
        vector<int> p = colorful_path(n, adj, k, col);
        assert(!p.empty() == brute(true));
        if (!p.empty()) check_path(p, true);
        int trials = (int)ceil(exp((double)k) * log(1e6));
        vector<int> q = k_path(n, adj, k, trials, trng());
        bool exists = k <= n && brute(false);
        assert(!q.empty() == exists);
        if (!q.empty()) check_path(q, false);
    }
    puts("color-coding-k-path: all tests passed");
    return 0;
}
