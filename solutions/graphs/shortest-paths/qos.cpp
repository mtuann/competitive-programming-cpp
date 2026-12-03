// Problem: QOS - Chất lượng dịch vụ
// Judge: VN SPOJ
// Source URL: https://vn.spoj.com/problems/QOS/
// Topic: shortest paths with bounded extra slack and k-th lexicographic reconstruction
// Idea: run reverse Dijkstra to get dist[u], DP on (u, extra) with extra <= Cmin, then reconstruct greedily
// Vertices are 1..n as in the input (index 0 unused).

#include <algorithm>
#include <cstdio>
#include <functional>
#include <iostream>
#include <limits>
#include <queue>
#include <utility>
#include <vector>

using namespace std;

// Input is up to 10^5 lines; read it with fread (plain cin is slow on some libc++ builds).
static char ibuf[1 << 16];
static size_t ipos = 0, ilen = 0;

static int read_char() {
    if (ipos == ilen) {
        ilen = fread(ibuf, 1, sizeof(ibuf), stdin);
        ipos = 0;
        if (ilen == 0) return -1;
    }
    return ibuf[ipos++];
}

static long long read_int() {
    int c = read_char();
    while (c != '-' && (c < '0' || c > '9')) c = read_char();
    bool neg = c == '-';
    if (neg) c = read_char();
    long long x = 0;
    for (; c >= '0' && c <= '9'; c = read_char()) x = x * 10 + (c - '0');
    return neg ? -x : x;
}

struct Edge {
    int to;
    int weight;
};

int main() {
    ios::sync_with_stdio(false);

    int n = (int)read_int(), m = (int)read_int(), target = (int)read_int();
    long long k = read_int();

    vector<vector<Edge>> graph(n + 1), reverse_graph(n + 1);
    int cmin = numeric_limits<int>::max();

    for (int i = 0; i < m; ++i) {
        int u = (int)read_int(), v = (int)read_int(), w = (int)read_int();
        graph[u].push_back({v, w});
        reverse_graph[v].push_back({u, w});
        cmin = min(cmin, w);
    }

    if (m == 0) cmin = 0;

    for (int u = 1; u <= n; ++u) {
        sort(graph[u].begin(), graph[u].end(),
             [](const Edge& a, const Edge& b) {
                 if (a.to != b.to) return a.to < b.to;
                 return a.weight < b.weight;
             });
    }

    const long long inf = numeric_limits<long long>::max() / 4;
    vector<long long> dist(n + 1, inf);
    priority_queue<pair<long long, int>,
                   vector<pair<long long, int>>,
                   greater<pair<long long, int>>> pq;

    dist[target] = 0;
    pq.push({0, target});

    while (!pq.empty()) {
        pair<long long, int> top = pq.top();
        pq.pop();
        long long du = top.first;
        int u = top.second;
        if (du != dist[u]) continue;

        for (const Edge& edge : reverse_graph[u]) {
            int v = edge.to;
            long long nd = du + edge.weight;
            if (nd < dist[v]) {
                dist[v] = nd;
                pq.push({nd, v});
            }
        }
    }

    if (dist[1] == inf) {
        cout << -1 << '\n';
        return 0;
    }

    vector<int> order(n);
    for (int i = 0; i < n; ++i) order[i] = i + 1;
    sort(order.begin(), order.end(),
         [&](int a, int b) {
             if (dist[a] != dist[b]) return dist[a] < dist[b];
             return a < b;
         });

    const long long cap = k;
    vector<vector<long long>> dp(cmin + 1, vector<long long>(n + 1, 0));

    auto add_capped = [&](long long& current, long long value) {
        current += value;
        if (current > cap) current = cap;
    };

    for (int extra = 0; extra <= cmin; ++extra) {
        for (int u : order) {
            if (dist[u] == inf) continue;

            long long ways = (u == target ? 1 : 0);
            for (const Edge& edge : graph[u]) {
                int v = edge.to;
                if (dist[v] == inf) continue;

                long long next_extra = extra + dist[u] - edge.weight - dist[v];
                if (next_extra < 0) continue;

                add_capped(ways, dp[static_cast<int>(next_extra)][v]);
                if (ways == cap) break;
            }
            dp[extra][u] = ways;
        }
    }

    if (dp[cmin][1] < k) {
        cout << -1 << '\n';
        return 0;
    }

    vector<int> path;
    path.push_back(1);

    int u = 1;
    int extra = cmin;
    long long need = k;

    while (true) {
        if (u == target) {
            if (need == 1) break;
            --need;
        }

        bool found = false;

        for (const Edge& edge : graph[u]) {
            int v = edge.to;
            if (dist[v] == inf) continue;

            long long next_extra = extra + dist[u] - edge.weight - dist[v];
            if (next_extra < 0) continue;

            long long cnt = dp[static_cast<int>(next_extra)][v];
            if (need > cnt) {
                need -= cnt;
                continue;
            }

            path.push_back(v);
            u = v;
            extra = static_cast<int>(next_extra);
            found = true;
            break;
        }

        if (!found) {
            cout << -1 << '\n';
            return 0;
        }
    }

    cout << path.size() << '\n';
    for (int i = 0; i < static_cast<int>(path.size()); ++i) {
        if (i) cout << ' ';
        cout << path[i];
    }
    cout << '\n';
    return 0;
}
