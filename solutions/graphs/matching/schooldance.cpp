// Problem: School Dance
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1696
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/matching/schooldance/
// Topic: maximum bipartite matching (Kuhn's augmenting paths), printing the pairs
// Idea: boys are the left side 1..n, girls the right side 1..m, every potential pair an edge, read directly.
// Kuhn: n searches of O(m + k) each, at most 500 * 1500 = 7.5 * 10^5 steps; any maximum matching is accepted.

#include <iostream>
#include <vector>

using namespace std;

struct Kuhn {
    int nl, nr;
    vector<vector<int>> adj;
    vector<int> match_l, match_r, seen;
    int stamp = 0;

    Kuhn(int nl, int nr) : nl(nl), nr(nr), adj(nl + 1), match_l(nl + 1, 0), match_r(nr + 1, 0), seen(nr + 1, 0) {}

    void add_edge(int u, int v) { adj[u].push_back(v); }

    bool try_kuhn(int u) {
        for (int v : adj[u]) {
            if (seen[v] == stamp) continue;
            seen[v] = stamp;
            if (match_r[v] == 0 || try_kuhn(match_r[v])) {
                match_l[u] = v;
                match_r[v] = u;
                return true;
            }
        }
        return false;
    }

    int max_matching() {
        int size = 0;
        for (int u = 1; u <= nl; ++u) {
            ++stamp;
            if (try_kuhn(u)) ++size;
        }
        return size;
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, m, k;
    cin >> n >> m >> k;
    Kuhn km(n, m);
    for (int i = 0; i < k; ++i) {
        int a, b;
        cin >> a >> b;
        km.add_edge(a, b);
    }

    cout << km.max_matching() << '\n';
    for (int u = 1; u <= n; ++u)
        if (km.match_l[u]) cout << u << ' ' << km.match_l[u] << '\n';
    return 0;
}
