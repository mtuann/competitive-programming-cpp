// Problem: MUL
// Judge: AtCoder (ARC 085 E)
// Source URL: https://atcoder.jp/contests/arc085/tasks/arc085_c
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/min-cut-modeling/mul/
// Limits: 1 <= N <= 100; |a_i| <= 10^9; smash any multiples-of-x sets, maximise the sum of the gems kept; 2 s.
// The kept set is exactly a set closed under divisors (keep i => keep every divisor of i), so the answer is a
// maximum-weight closure with rules "i needs d" for every proper divisor d of i: max_weight_closure of
// templates/graphs/max-weight-closure.cpp (items 1..N, s = 0, t = N + 1). The sum of the positive a_i reaches
// 10^11, so every capacity is long long.

#include <iostream>
#include <limits>
#include <queue>
#include <utility>
#include <vector>

using namespace std;

struct Dinic {
    struct Edge {
        int to, rev;
        long long cap;
    };

    int n;
    vector<vector<Edge>> g;
    vector<int> level, ptr;

    explicit Dinic(int n) : n(n), g(n), level(n), ptr(n) {}

    void add_edge(int u, int v, long long cap) {
        Edge a{v, static_cast<int>(g[v].size()), cap};
        Edge b{u, static_cast<int>(g[u].size()), 0};
        g[u].push_back(a);
        g[v].push_back(b);
    }

    bool bfs(int s, int t) {
        fill(level.begin(), level.end(), -1);
        queue<int> q;
        level[s] = 0;
        q.push(s);
        while (!q.empty()) {
            int u = q.front();
            q.pop();
            for (const Edge &e : g[u]) {
                if (e.cap > 0 && level[e.to] == -1) {
                    level[e.to] = level[u] + 1;
                    q.push(e.to);
                }
            }
        }
        return level[t] != -1;
    }

    long long dfs(int u, int t, long long pushed) {
        if (u == t || pushed == 0) return pushed;
        for (int &cid = ptr[u]; cid < static_cast<int>(g[u].size()); ++cid) {
            Edge &e = g[u][cid];
            if (e.cap == 0 || level[e.to] != level[u] + 1) continue;
            long long tr = dfs(e.to, t, min(pushed, e.cap));
            if (tr == 0) continue;
            e.cap -= tr;
            g[e.to][e.rev].cap += tr;
            return tr;
        }
        return 0;
    }

    long long max_flow(int s, int t) {
        long long flow = 0;
        while (bfs(s, t)) {
            fill(ptr.begin(), ptr.end(), 0);
            while (long long pushed = dfs(s, t, numeric_limits<long long>::max() / 4)) {
                flow += pushed;
            }
        }
        return flow;
    }

    vector<bool> min_cut_side(int s) {
        vector<bool> side(n, false);
        queue<int> q;
        side[s] = true;
        q.push(s);
        while (!q.empty()) {
            int u = q.front();
            q.pop();
            for (const Edge &e : g[u])
                if (e.cap > 0 && !side[e.to]) side[e.to] = true, q.push(e.to);
        }
        return side;
    }
};

pair<long long, vector<bool>> max_weight_closure(const vector<long long>& w, const vector<pair<int, int>>& needs) {
    int n = (int)w.size() - 1, s = 0, t = n + 1;
    long long positive = 0;
    for (int i = 1; i <= n; ++i)
        if (w[i] > 0) positive += w[i];
    const long long INF = positive + 1;
    Dinic d(n + 2);
    for (int i = 1; i <= n; ++i) {
        if (w[i] > 0) d.add_edge(s, i, w[i]);
        if (w[i] < 0) d.add_edge(i, t, -w[i]);
    }
    for (auto [i, j] : needs) d.add_edge(i, j, INF);
    long long cut = d.max_flow(s, t);
    vector<bool> side = d.min_cut_side(s), chosen(n + 1, false);
    for (int i = 1; i <= n; ++i) chosen[i] = side[i];
    return {positive - cut, chosen};
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<long long> w(n + 1);
    for (int i = 1; i <= n; ++i) cin >> w[i];
    vector<pair<int, int>> needs;
    for (int i = 2; i <= n; ++i)
        for (int d = 1; d < i; ++d)
            if (i % d == 0) needs.push_back({i, d});  // keeping gem i forces keeping gem d
    cout << max_weight_closure(w, needs).first << '\n';
    return 0;
}
