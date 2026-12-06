// Luogu P4716 【模板】最小树形图 (minimum arborescence), Tarjan version: the total weight of a minimum arborescence
// rooted at r, or -1 when some vertex cannot be reached from r.
// Limits: n <= 100, m <= 10^4, 1 <= w <= 10^6, 1 s / 250 MB (statement on luogu.com.cn, read 2026-12-05).
// Approach: Tarjan's O(m log m) contraction with a leftist heap of entering edges per contracted vertex and a
// rollback DSU: the DirectedMST struct of solutions/graphs/directed-mst/directedmst.cpp (templates/graphs/
// directed-mst-tarjan.cpp) unchanged; solve(r) returns false when some vertex has no entering edge left.
// Self-loops never belong to an arborescence, so they are dropped while reading; parallel edges stay in the heap.
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/directed-mst/

#include <cstdio>
#include <utility>
#include <vector>

using namespace std;

struct DirectedMST {
    struct Edge {
        int u, v;
        long long w;
    };
    int n, m;
    vector<Edge> e;                     // e[1..m]
    vector<int> lc, rc, rk;             // leftist heap over edge numbers; node 0 = empty, rk[0] = 0
    vector<long long> key, lazy;        // key[x] is exact once every ancestor of x has been pushed
    vector<int> dsu, dsz;               // rollback DSU: union by size, no path compression
    vector<pair<int, int>> history;     // (attached root, its new parent)
    long long total = 0;
    vector<int> in;                     // in[v] = chosen edge entering v

    DirectedMST(int n_, const vector<Edge>& edges)
        : n(n_), m((int)edges.size() - 1), e(edges), lc(m + 1, 0), rc(m + 1, 0), rk(m + 1, 0), key(m + 1, 0),
          lazy(m + 1, 0), dsu(n + 1), dsz(n + 1, 1), in(n + 1, 0) {
        for (int v = 0; v <= n; ++v) dsu[v] = v;
    }

    void apply(int x, long long d) { if (x) key[x] += d, lazy[x] += d; }
    void push(int x) { if (lazy[x]) apply(lc[x], lazy[x]), apply(rc[x], lazy[x]), lazy[x] = 0; }
    int merge(int a, int b) {  // both are roots with exact keys
        if (!a || !b) return a ^ b;
        if (key[b] < key[a]) swap(a, b);
        push(a);
        rc[a] = merge(rc[a], b);
        if (rk[lc[a]] < rk[rc[a]]) swap(lc[a], rc[a]);
        rk[a] = rk[rc[a]] + 1;
        return a;
    }
    int pop(int a) { push(a); return merge(lc[a], rc[a]); }

    int find(int x) const { while (dsu[x] != x) x = dsu[x]; return x; }
    bool join(int a, int b) {
        a = find(a), b = find(b);
        if (a == b) return false;
        if (dsz[a] < dsz[b]) swap(a, b);
        dsu[b] = a, dsz[a] += dsz[b];
        history.push_back({b, a});
        return true;
    }
    void rollback(size_t t) {
        while (history.size() > t) {
            auto [b, a] = history.back();
            history.pop_back();
            dsu[b] = b, dsz[a] -= dsz[b];
        }
    }

    bool solve(int r) {
        vector<int> heap(n + 1, 0);
        for (int i = 1; i <= m; ++i) {
            key[i] = e[i].w, lazy[i] = 0, lc[i] = rc[i] = 0, rk[i] = 1;
            heap[e[i].v] = merge(heap[e[i].v], i);
        }
        total = 0;
        vector<int> seen(n + 1, 0), path(n + 1), chosen(n + 1);  // seen[x] = walk that reached x, -1 = fresh again
        struct Cycle { int rep; size_t time; vector<int> edges; };
        vector<Cycle> cycles;
        seen[r] = r;
        for (int s = 1; s <= n; ++s) {
            int u = s, top = 0;
            while (seen[u] <= 0) {  // u is a current (contracted) vertex without its entering edge yet
                if (!heap[u]) return false;  // nothing enters u: unreachable from r
                int id = heap[u];
                long long w = key[id];
                total += w;                            // charge the cheapest entering edge ...
                apply(heap[u], -w);                    // ... and make the others relative to it
                heap[u] = pop(heap[u]);
                chosen[top] = id, path[top++] = u, seen[u] = s;
                u = find(e[id].u);
                if (seen[u] == s) {  // the walk closed a cycle through u: contract it
                    int cyc = 0, end = top;
                    size_t time = history.size();
                    int x;
                    do cyc = merge(cyc, heap[x = path[--top]]);
                    while (join(u, x));
                    u = find(u);
                    heap[u] = cyc, seen[u] = -1;
                    cycles.push_back({u, time, vector<int>(chosen.begin() + top, chosen.begin() + end)});
                }
            }
            for (int i = 0; i < top; ++i) in[find(e[chosen[i]].v)] = chosen[i];
        }
        // Expand the cycles, last formed first: inside a cycle every vertex keeps its cycle edge, except the one
        // that the edge entering the whole cycle really enters.
        for (int k = (int)cycles.size() - 1; k >= 0; --k) {
            rollback(cycles[k].time);
            int enter = in[cycles[k].rep];
            for (int id : cycles[k].edges) in[find(e[id].v)] = id;
            in[find(e[enter].v)] = enter;
        }
        in[r] = 0;
        return true;
    }
};

int main() {
    int n, m, r;
    if (scanf("%d %d %d", &n, &m, &r) != 3) return 0;
    vector<DirectedMST::Edge> edges(1);  // edges[1..]
    for (int i = 0; i < m; ++i) {
        int u, v;
        long long w;
        if (scanf("%d %d %lld", &u, &v, &w) != 3) return 0;
        if (u != v) edges.push_back({u, v, w});
    }
    DirectedMST d(n, edges);
    printf("%lld\n", d.solve(r) ? d.total : -1LL);
    return 0;
}
