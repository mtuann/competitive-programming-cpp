// Stress test: subtree_distinct (small-to-large-subtree-merge.cpp) against a brute force that walks every subtree and counts its distinct colors,
// on random trees (random roots, labels not growing downwards, few or many colors, colors up to 10^9), plus the
// deepest and widest shapes at 2 * 10^5 vertices (a path rooted at an end and in the middle, a star, a caterpillar),
// which must run without recursion.
#define main template_demo_main
#include "small-to-large-subtree-merge.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <random>
#include <set>

mt19937 rng(20261203);

vector<int> brute(const vector<vector<int>>& adj, const vector<int>& color, int root) {
    int n = (int)adj.size() - 1;
    vector<int> parent(n + 1, 0), order = {root};
    for (int i = 0; i < (int)order.size(); ++i)
        for (int v : adj[order[i]])
            if (v != parent[order[i]]) parent[v] = order[i], order.push_back(v);
    vector<int> ans(n + 1, 0);
    for (int u = 1; u <= n; ++u) {
        set<int> seen;
        for (int x = 1; x <= n; ++x) {  // x is in the subtree of u iff u is on the path from x to the root
            int y = x;
            while (y != 0 && y != u) y = parent[y];
            if (y == u) seen.insert(color[x]);
        }
        ans[u] = (int)seen.size();
    }
    return ans;
}

vector<vector<int>> random_tree(int n) {
    vector<int> label(n + 1);
    for (int i = 1; i <= n; ++i) label[i] = i;
    shuffle(label.begin() + 1, label.end(), rng);
    vector<vector<int>> adj(n + 1);
    for (int i = 2; i <= n; ++i) {
        int p = rng() % 4 == 0 ? i - 1 : 1 + (int)(rng() % (i - 1));
        adj[label[p]].push_back(label[i]);
        adj[label[i]].push_back(label[p]);
    }
    return adj;
}

int main() {
    for (int round = 0; round < 3000; ++round) {
        int n = 1 + (int)(rng() % 12);
        auto adj = random_tree(n);
        int k = 1 + (int)(rng() % (round % 3 == 0 ? 2 : n));
        vector<int> color(n + 1);
        for (int v = 1; v <= n; ++v) color[v] = round % 5 == 0 ? 1000000000 - (int)(rng() % k) : 1 + (int)(rng() % k);
        int root = 1 + (int)(rng() % n);
        assert(subtree_distinct(adj, color, root) == brute(adj, color, root));
    }
    const int N = 200000;
    vector<int> color(N + 1);
    for (int v = 1; v <= N; ++v) color[v] = 1 + (int)(rng() % 1000);
    vector<vector<int>> path(N + 1), star(N + 1), cat(N + 1);
    for (int i = 1; i < N; ++i) path[i].push_back(i + 1), path[i + 1].push_back(i);
    for (int i = 2; i <= N; ++i) star[1].push_back(i), star[i].push_back(1);
    for (int i = 2; i <= N; ++i) {  // a spine 1..N/2 with one leaf hanging at every spine vertex
        int p = i <= N / 2 ? i - 1 : i - N / 2;
        cat[p].push_back(i), cat[i].push_back(p);
    }
    vector<int> distinct_colors(N + 1, 0);  // distinct colors of the suffix i..N of the path
    {
        set<int> s;
        for (int i = N; i >= 1; --i) s.insert(color[i]), distinct_colors[i] = (int)s.size();
    }
    auto a = subtree_distinct(path, color, 1);
    for (int v = 1; v <= N; ++v) assert(a[v] == distinct_colors[v]);
    a = subtree_distinct(path, color, N / 2);
    assert(a[N / 2] == distinct_colors[1]);
    a = subtree_distinct(star, color, 1);
    assert(a[1] == distinct_colors[1] && a[2] == 1);
    a = subtree_distinct(cat, color, 1);
    assert(a[1] == distinct_colors[1]);
    cout << "small-to-large-subtree-merge: ok\n";
    return 0;
}
