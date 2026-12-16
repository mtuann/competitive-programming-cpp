// Problem: Passport (JOI Spring Camp 2023, Contest 1)
// Judge: AtCoder
// Source URL: https://atcoder.jp/contests/joisp2023/tasks/joisp2023_c
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/segment-tree-graph/passport/
// Topic: segment tree graph (range-to-vertex rules, multi-source Dijkstra with unequal start values)
// Idea: A[i] = fewest passports in a chain i = p1, p2, ..., pk (each p(t+1) inside the range of p(t)) whose last range
//       contains 1; B[i] the same for N. Both satisfy A[i] = 1 + min over j in [L_i, R_i] of A[j] (A[i] = 1 if L_i = 1):
//       a range-to-vertex rule [L_i, R_i] -> i of cost 1 per country. The answer for X is
//       min over v of (passports before v on a chain from X) + A[v] + B[v] - 1, a third run on the same graph started
//       with value A[i] + B[i] - 1 at every i.
// Complexity: 3S + about 2N log2 S edges (S = power of two >= N); three Dijkstra runs, O(N log^2 N) in all.

#include <cstdio>
#include <limits>
#include <queue>
#include <string>
#include <vector>

using namespace std;

const long long INF = numeric_limits<long long>::max() / 4;

// The template's SegmentTreeGraph, cut down to what this task uses (vertices 1..n, ranges inclusive).
struct SegmentTreeGraph {
    struct Edge {
        int to;
        long long w;
    };
    int n, S;
    vector<vector<Edge>> adj;

    explicit SegmentTreeGraph(int n_) : n(n_), S(1) {
        while (S < n) S *= 2;
        adj.assign(3 * S, {});
        for (int k = 1; k < S; ++k)
            for (int c : {2 * k, 2 * k + 1}) {
                adj[k].push_back({c, 0});                // out tree: parent -> child
                adj[in_id(c)].push_back({in_id(k), 0});  // in tree: child -> parent
            }
    }
    int leaf(int v) const { return S + v - 1; }
    int in_id(int k) const { return k >= S ? k : 2 * S + k; }  // leaves are shared
    int node_count() const { return static_cast<int>(adj.size()); }

    template <class F>
    void cover(int l, int r, F f) const {
        for (int lo = leaf(l), hi = leaf(r) + 1; lo < hi; lo /= 2, hi /= 2) {
            if (lo & 1) f(lo++);
            if (hi & 1) f(--hi);
        }
    }
    void add_range_to_vertex(int l, int r, int v, long long w) {
        cover(l, r, [&](int k) { adj[in_id(k)].push_back({leaf(v), w}); });
    }

    // init[id] = starting distance of node id (INF = not a source).
    vector<long long> dijkstra(vector<long long> dist) const {
        dist.resize(node_count(), INF);
        using Item = pair<long long, int>;
        priority_queue<Item, vector<Item>, greater<Item>> pq;
        for (int x = 0; x < node_count(); ++x)
            if (dist[x] < INF) pq.push({dist[x], x});
        while (!pq.empty()) {
            auto [d, x] = pq.top();
            pq.pop();
            if (d != dist[x]) continue;  // stale entry
            for (const Edge &e : adj[x])
                if (d + e.w < dist[e.to]) {
                    dist[e.to] = d + e.w;
                    pq.push({dist[e.to], e.to});
                }
        }
        return dist;
    }
};

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<int> L(n + 1), R(n + 1);
    for (int i = 1; i <= n; ++i) scanf("%d %d", &L[i], &R[i]);

    SegmentTreeGraph g(n);
    // From any country j in [L_i, R_i] one more passport (the one of i) is enough to go on as from i.
    for (int i = 1; i <= n; ++i) g.add_range_to_vertex(L[i], R[i], i, 1);

    vector<long long> initA(g.node_count(), INF), initB(g.node_count(), INF);
    for (int i = 1; i <= n; ++i) {
        if (L[i] == 1) initA[g.leaf(i)] = 1;
        if (R[i] == n) initB[g.leaf(i)] = 1;
    }
    vector<long long> A = g.dijkstra(initA), B = g.dijkstra(initB);

    vector<long long> initC(g.node_count(), INF);
    for (int i = 1; i <= n; ++i) {
        long long a = A[g.leaf(i)], b = B[g.leaf(i)];
        if (a < INF && b < INF) initC[g.leaf(i)] = a + b - 1;  // passport i is counted in both A and B
    }
    vector<long long> C = g.dijkstra(initC);

    int q;
    scanf("%d", &q);
    string out;
    while (q--) {
        int x;
        scanf("%d", &x);
        long long c = C[g.leaf(x)];
        out += to_string(c >= INF ? -1 : c) + '\n';
    }
    fputs(out.c_str(), stdout);
    return 0;
}
