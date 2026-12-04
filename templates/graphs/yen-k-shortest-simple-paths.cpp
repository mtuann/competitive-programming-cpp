// Template: k shortest simple (loopless) paths from s to t (Yen's algorithm with Lawler's deviation index)
// Signal: "the k shortest routes that never visit a vertex twice", "the k-th shortest simple path", n up to a few
//   hundred and k up to a few hundred (each answer costs up to n Dijkstra runs).
// Assumes: directed graph on vertices 1..n (YenKsp g(n)), add_edge(u, v, w) read directly from a 1-based input;
//   weights w >= 0; parallel edges allowed (paths are told apart by their edge ids); for an undirected graph add
//   both directions. s == t gives the single path {s} of length 0.
// Exposes: g.solve(s, t, k) -> up to k Path {len, v (vertices s..t), e (edge ids)} in non-decreasing len; ties in
//   any order.
// Complexity: O(k * n * (n + m) log m) time (one Dijkstra per spur vertex); memory O(k * n + n + m) for the
//   candidates.
// Main trap: a candidate must remember its deviation index and the first edges banned there; spurring from the
//   start of every path, without banning the first edges of the earlier answers, outputs the same path twice.
// Demo input: n m s t k, then m directed edges "u v w". Demo output: one line per path, "len: v1 v2 ... t".
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/k-shortest-paths/

#include <algorithm>
#include <cstdio>
#include <functional>
#include <queue>
#include <utility>
#include <vector>

using namespace std;

struct YenKsp {
    struct Edge {
        int u, v;
        long long w;
    };
    struct Path {
        long long len;
        vector<int> v;  // vertices, v.front() == s, v.back() == t
        vector<int> e;  // edge ids, e[i] goes from v[i] to v[i + 1]
    };
    int n;
    vector<Edge> edges;
    vector<vector<int>> out;

    explicit YenKsp(int n) : n(n), out(n + 1) {}

    void add_edge(int u, int v, long long w) {
        out[u].push_back(static_cast<int>(edges.size()));
        edges.push_back({u, v, w});
    }

    // shortest from -> t avoiding the blocked vertices and the banned first edges; false if t is unreachable
    bool spur(int from, int t, const vector<char> &blocked, const vector<int> &banned, long long &len, vector<int> &path) {
        const long long INF = -1;
        vector<long long> dist(n + 1, INF);
        vector<int> via(n + 1, -1);
        priority_queue<pair<long long, int>, vector<pair<long long, int>>, greater<>> pq;
        dist[from] = 0;
        pq.push({0, from});
        while (!pq.empty()) {
            auto [d, x] = pq.top();
            pq.pop();
            if (d != dist[x]) continue;
            if (x == t) break;
            for (int id : out[x]) {
                int y = edges[id].v;
                if (blocked[y] || y == from) continue;
                if (x == from && find(banned.begin(), banned.end(), id) != banned.end()) continue;
                long long nd = d + edges[id].w;
                if (dist[y] == INF || nd < dist[y]) dist[y] = nd, via[y] = id, pq.push({nd, y});
            }
        }
        if (dist[t] == INF) return false;
        len = dist[t];
        path.clear();
        for (int x = t; x != from; x = edges[via[x]].u) path.push_back(via[x]);
        reverse(path.begin(), path.end());
        return true;
    }

    vector<Path> solve(int s, int t, int k) {
        struct Cand {
            long long len;
            vector<int> e;       // edge ids of the whole path
            int dev;             // deviation index: the path leaves its parent at vertex number dev
            vector<int> banned;  // first edges banned at vertex number dev
        };
        vector<Cand> pool;
        auto cmp = [&](int a, int b) { return pool[a].len > pool[b].len; };
        priority_queue<int, vector<int>, decltype(cmp)> cand(cmp);
        vector<char> blocked(n + 1, 0);
        long long len;
        vector<int> p;
        if (!spur(s, t, blocked, {}, len, p)) return {};
        pool.push_back({len, p, 0, {}});
        cand.push(0);

        vector<Path> res;
        while (static_cast<int>(res.size()) < k && !cand.empty()) {
            int id = cand.top();
            cand.pop();
            Cand c = pool[id];
            Path P{c.len, {s}, c.e};
            for (int eid : c.e) P.v.push_back(edges[eid].v);
            res.push_back(P);
            // Lawler: the paths that share this one's first i edges (i >= dev) and leave it at vertex i
            fill(blocked.begin(), blocked.end(), 0);
            long long root = 0;
            for (int i = 0; i < c.dev; ++i) blocked[P.v[i]] = 1, root += edges[c.e[i]].w;
            for (int i = c.dev; i < static_cast<int>(c.e.size()); ++i) {
                vector<int> banned = i == c.dev ? c.banned : vector<int>{};
                banned.push_back(c.e[i]);
                if (spur(P.v[i], t, blocked, banned, len, p)) {
                    vector<int> e(c.e.begin(), c.e.begin() + i);
                    e.insert(e.end(), p.begin(), p.end());
                    pool.push_back({root + len, e, i, banned});
                    cand.push(static_cast<int>(pool.size()) - 1);
                }
                blocked[P.v[i]] = 1;
                root += edges[c.e[i]].w;
            }
        }
        return res;
    }
};

int main() {
    int n, m, s, t, k;
    if (scanf("%d %d %d %d %d", &n, &m, &s, &t, &k) != 5) return 0;
    YenKsp g(n);
    for (int i = 0; i < m; ++i) {
        int u, v;
        long long w;
        scanf("%d %d %lld", &u, &v, &w);
        g.add_edge(u, v, w);
    }
    for (auto &P : g.solve(s, t, k)) {
        printf("%lld:", P.len);
        for (int x : P.v) printf(" %d", x);
        printf("\n");
    }
    return 0;
}
