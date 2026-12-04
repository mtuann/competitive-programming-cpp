// Problem: Enumerate Triangles
// Judge: Library Checker
// Source URL: https://judge.yosupo.jp/problem/enumerate_triangles
// Topic: triangle counting (orientation by degree, O(m sqrt m))
// Idea: orient every edge from the endpoint with the smaller (degree, id) to the larger one; every out-degree is then
// at most sqrt(2m). For each vertex a, mark its out-neighbors; for each out-neighbor b, every out-neighbor c of b
// that is marked closes the triangle a-b-c. Each triangle is found exactly once, from its lowest vertex.
// Complexity: O(n + m sqrt m) time, O(n + m) memory; n, m <= 10^5.

#include <iostream>
#include <utility>
#include <vector>

using namespace std;

vector<vector<int>> orient_by_degree(int n, const vector<pair<int, int>>& edges) {
    vector<int> deg(n + 1, 0);
    for (auto [u, v] : edges) ++deg[u], ++deg[v];
    auto before = [&](int u, int v) { return deg[u] < deg[v] || (deg[u] == deg[v] && u < v); };
    vector<vector<int>> out(n + 1);
    for (auto [u, v] : edges) {
        if (before(u, v)) out[u].push_back(v);
        else out[v].push_back(u);
    }
    return out;
}

template <class F>
void for_each_triangle(const vector<vector<int>>& out, F&& f) {
    int n = static_cast<int>(out.size()) - 1;
    vector<char> mark(n + 1, 0);
    for (int a = 1; a <= n; ++a) {
        for (int c : out[a]) mark[c] = 1;
        for (int b : out[a])
            for (int c : out[b])
                if (mark[c]) f(a, b, c);
        for (int c : out[a]) mark[c] = 0;
    }
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    const long long MOD = 998244353;
    int n, m;
    cin >> n >> m;
    vector<long long> x(n + 1);
    for (int v = 1; v <= n; ++v) cin >> x[v];
    vector<pair<int, int>> edges(m);
    for (auto& [u, v] : edges) {
        cin >> u >> v;
        ++u, ++v;  // the judge numbers vertices 0..n-1; the template uses 1..n
    }
    long long ans = 0;
    for_each_triangle(orient_by_degree(n, edges), [&](int a, int b, int c) {
        ans = (ans + x[a] * x[b] % MOD * x[c]) % MOD;
    });
    cout << ans << '\n';
}
