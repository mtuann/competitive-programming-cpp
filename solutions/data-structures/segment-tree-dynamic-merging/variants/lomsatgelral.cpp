// Problem: 600E - Lomsat gelral
// Judge: Codeforces
// Source URL: https://codeforces.com/problemset/problem/600/E
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/segment-tree-dynamic-merging/lomsatgelral/
// Idea (small to large, "DSU on tree" with maps): every vertex owns a map color -> count of its subtree, plus the
// largest count best and the sum of the colors with that count. A child's map is merged into the parent's by moving
// the smaller map into the larger one. Counts only grow, so each moved (color, count) updates best / sum in O(1):
// a larger count resets them, an equal count adds the color.
// Convention: vertices 1..n, root 1, edges read as undirected; colors in [1, n].
// Complexity: every (color, count) entry moves O(log n) times (its map at least doubles), each move is a map
// operation: O(n log^2 n) time, O(n) memory.

#include <iostream>
#include <map>
#include <utility>
#include <vector>

using namespace std;

struct Bag {
    map<int, int> cnt;  // color -> how many vertices of that color
    int best = 0;       // largest count
    long long sum = 0;  // sum of the colors whose count equals best
    void add(int color, int k) {
        int c = (cnt[color] += k);
        if (c > best) best = c, sum = color;
        else if (c == best) sum += color;
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<int> color(n + 1);
    for (int v = 1; v <= n; ++v) cin >> color[v];
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < n - 1; ++i) {
        int x, y;
        cin >> x >> y;
        adj[x].push_back(y);
        adj[y].push_back(x);
    }
    vector<int> order, parent(n + 1, 0), st = {1};  // iterative DFS order (a path of 1e5 vertices)
    parent[1] = -1;
    while (!st.empty()) {
        int v = st.back();
        st.pop_back();
        order.push_back(v);
        for (int u : adj[v])
            if (u != parent[v]) parent[u] = v, st.push_back(u);
    }
    vector<Bag> bag(n + 1);
    vector<long long> answer(n + 1);
    for (int i = n - 1; i >= 0; --i) {  // children before parents: bag[v] already holds its children's colors
        int v = order[i];
        bag[v].add(color[v], 1);
        answer[v] = bag[v].sum;
        int p = parent[v];
        if (p > 0) {
            if (bag[p].cnt.size() < bag[v].cnt.size()) swap(bag[p], bag[v]);  // keep the larger map at p
            for (auto [c, k] : bag[v].cnt) bag[p].add(c, k);
            bag[v] = Bag();  // free the small map
        }
    }
    for (int v = 1; v <= n; ++v) cout << answer[v] << (v < n ? ' ' : '\n');
    return 0;
}
