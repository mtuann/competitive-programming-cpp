// K-Shortest Walk (Library Checker k_shortest_walk): the lengths of the K shortest s-t walks, -1 when fewer exist.
// Solution: the KShortestWalks template (templates/graphs/k-shortest-walks-eppstein.cpp), vertices 1..N; the judge's
//   vertices are 0-based, so every vertex is shifted by one right after reading (the only conversion).
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/k-shortest-paths/

#include <algorithm>
#include <cstdio>
#include <functional>
#include <queue>
#include <string>
#include <tuple>
#include <utility>
#include <vector>

using namespace std;

struct KShortestWalks {
    struct Edge {
        int u, v;
        long long w;
    };
    // a node of a persistent leftist heap; node 0 is the empty heap
    struct Node {
        long long key;  // sidetrack cost delta(e) = w + d[v] - d[u] >= 0
        int head;       // head v of the sidetrack edge u -> v
        int l, r, rk;   // children; rk = nodes on the right spine (the leftist page's dist), rk[0] = 0
    };
    int n;
    vector<Edge> edges;
    vector<Node> pool;

    explicit KShortestWalks(int n) : n(n), pool(1, Node{0, 0, 0, 0, 0}) {}

    void add_edge(int u, int v, long long w) { edges.push_back({u, v, w}); }

    int copy_of(int a) {
        pool.push_back(pool[a]);
        return static_cast<int>(pool.size()) - 1;
    }
    // persistent merge: copies only the nodes on the merge path, never changes a or b
    int merge(int a, int b) {
        if (!a || !b) return a ^ b;
        if (pool[b].key < pool[a].key) swap(a, b);
        int c = copy_of(a);
        int r = merge(pool[c].r, b);  // pool may grow here: index, never a reference
        pool[c].r = r;
        if (pool[pool[c].l].rk < pool[r].rk) swap(pool[c].l, pool[c].r);
        pool[c].rk = pool[pool[c].r].rk + 1;
        return c;
    }

    vector<long long> solve(int s, int t, int k) {
        const long long UNREACHED = -1;
        // 1. reverse Dijkstra from t: d[v] = dist(v -> t); tree[v] = id of the first edge of a shortest v -> t path
        vector<vector<int>> in(n + 1);
        for (int id = 0; id < static_cast<int>(edges.size()); ++id) in[edges[id].v].push_back(id);
        vector<long long> d(n + 1, UNREACHED);
        vector<int> tree(n + 1, -1), order;
        vector<char> done(n + 1, 0);
        priority_queue<pair<long long, int>, vector<pair<long long, int>>, greater<>> pq;
        d[t] = 0;
        pq.push({0, t});
        while (!pq.empty()) {
            auto [dv, v] = pq.top();
            pq.pop();
            if (done[v]) continue;
            done[v] = 1;
            order.push_back(v);  // settle order: tree[v]'s head is settled before v
            for (int id : in[v]) {
                int u = edges[id].u;
                long long nd = dv + edges[id].w;
                if (!done[u] && (d[u] == UNREACHED || nd < d[u])) d[u] = nd, tree[u] = id, pq.push({nd, u});
            }
        }
        if (d[s] == UNREACHED) return {};

        // 2. H0[v]: the sidetracks leaving v, sorted, as a left chain (a valid leftist heap with rk 1 everywhere)
        vector<vector<pair<long long, int>>> side(n + 1);
        for (int id = 0; id < static_cast<int>(edges.size()); ++id) {
            const Edge &e = edges[id];
            if (d[e.u] == UNREACHED || d[e.v] == UNREACHED || id == tree[e.u]) continue;
            side[e.u].push_back({e.w + d[e.v] - d[e.u], e.v});
        }
        // 3. H[v] = merge(H0[v], H[next(v)]): the sidetracks leaving any vertex of the tree path v -> t
        vector<int> H(n + 1, 0);
        for (int v : order) {
            auto &sv = side[v];
            sort(sv.begin(), sv.end(), greater<>());
            int chain = 0;
            for (auto [key, head] : sv) {
                pool.push_back(Node{key, head, chain, 0, 1});
                chain = static_cast<int>(pool.size()) - 1;
            }
            H[v] = merge(chain, tree[v] < 0 ? 0 : H[edges[tree[v]].v]);
        }

        // 4. best-first search over heap states: (length, node = the last sidetrack of the walk)
        vector<long long> ans{d[s]};
        priority_queue<pair<long long, int>, vector<pair<long long, int>>, greater<>> q;
        if (H[s]) q.push({d[s] + pool[H[s]].key, H[s]});
        while (static_cast<int>(ans.size()) < k && !q.empty()) {
            auto [len, x] = q.top();
            q.pop();
            ans.push_back(len);
            const Node &nx = pool[x];
            if (nx.l) q.push({len - nx.key + pool[nx.l].key, nx.l});      // replace the last sidetrack
            if (nx.r) q.push({len - nx.key + pool[nx.r].key, nx.r});      // by a heap child
            if (int h = H[nx.head]) q.push({len + pool[h].key, h});        // append a sidetrack after it
        }
        return ans;
    }
};

int main() {
    int n, m, s, t, k;
    if (scanf("%d %d %d %d %d", &n, &m, &s, &t, &k) != 5) return 0;
    KShortestWalks g(n);
    for (int i = 0; i < m; ++i) {
        int u, v;
        long long c;
        scanf("%d %d %lld", &u, &v, &c);
        g.add_edge(u + 1, v + 1, c);  // the one conversion: judge vertex u is vertex u + 1
    }
    vector<long long> ans = g.solve(s + 1, t + 1, k);
    string out;
    out.reserve(static_cast<size_t>(k) * 12);
    for (int i = 0; i < k; ++i) out += to_string(i < static_cast<int>(ans.size()) ? ans[i] : -1LL), out += '\n';
    fputs(out.c_str(), stdout);
}
