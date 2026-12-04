// Stress test: postman_undirected / postman_directed vs a state-space search. The brute force runs Dijkstra on states
// (vertex, set of edges used so far) from every start vertex s of an edge and asks for the cheapest walk back to
// (s, all edges): exactly the definition of the route, with no parity or matching argument. Small multigraphs with
// self-loops, parallel edges, zero weights, isolated vertices and disconnected edge sets (answer -1).
// Then fixed checks: the UVa 10296 sample (41), the page's worked example, and a 2-cycle-only directed graph.
#define main template_demo_main
#include "chinese-postman.cpp"
#undef main

#include <cassert>
#include <random>

static mt19937_64 rng(4242);
static long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

static long long brute(int n, const vector<WEdge> &e, bool directed) {
    int m = e.size();
    if (m == 0) return 0;
    const long long INF = numeric_limits<long long>::max() / 4;
    long long best = INF;
    int full = (1 << m) - 1;
    for (int s = 1; s <= n; ++s) {
        bool touches = false;
        for (const WEdge &x : e) touches |= (x.u == s || x.v == s);
        if (!touches) continue;
        vector<vector<long long>> dist(n + 1, vector<long long>(1 << m, INF));
        priority_queue<tuple<long long, int, int>, vector<tuple<long long, int, int>>, greater<>> pq;
        dist[s][0] = 0;
        pq.push({0, s, 0});
        while (!pq.empty()) {
            auto [d, v, mask] = pq.top();
            pq.pop();
            if (d != dist[v][mask]) continue;
            for (int i = 0; i < m; ++i) {
                int to = -1;
                if (e[i].u == v) to = e[i].v;
                else if (!directed && e[i].v == v) to = e[i].u;
                if (to < 0) continue;
                int nm = mask | (1 << i);
                if (d + e[i].w < dist[to][nm]) dist[to][nm] = d + e[i].w, pq.push({dist[to][nm], to, nm});
            }
        }
        best = min(best, dist[s][full]);
    }
    return best == INF ? -1 : best;
}

int main() {
    {  // UVa 10296 Jogging Trails sample
        vector<WEdge> e = {{1, 2, 3}, {2, 3, 4}, {3, 4, 5}, {1, 4, 10}, {1, 3, 12}};
        assert(postman_undirected(4, e) == 41);
        assert(brute(4, e, false) == 41);
    }
    {  // a 6-vertex example with four odd vertices, checked against the brute force
        vector<WEdge> e = {{1, 2, 4}, {2, 3, 3}, {3, 4, 2}, {4, 1, 5}, {1, 3, 6}, {2, 5, 1}, {5, 6, 2}, {6, 3, 2}};
        assert(postman_undirected(6, e) == brute(6, e, false));
    }
    {  // two separate directed 2-cycles: every vertex balanced, but no single closed walk
        vector<WEdge> e = {{1, 2, 1}, {2, 1, 1}, {3, 4, 1}, {4, 3, 1}};
        assert(postman_directed(4, e) == -1 && postman_undirected(4, e) == -1);
    }
    {  // a directed path 1 -> 2 -> 3 plus 3 -> 1: already Eulerian; adding 1 -> 3 forces 3 -> 1 to be repeated
        vector<WEdge> e = {{1, 2, 2}, {2, 3, 2}, {3, 1, 5}, {1, 3, 1}};
        assert(postman_directed(3, e) == 10 + 5);
    }
    for (int it = 0; it < 3000; ++it) {
        int n = rnd(1, 5);
        int m = rnd(0, 7);
        long long W = rnd(0, 1) ? 3 : 1000000000;
        vector<WEdge> e;
        bool conn = rnd(0, 3) != 0;
        for (int i = 0; i < m; ++i) {
            int a, b;
            if (conn && i > 0 && rnd(0, 2) != 0) {  // grow from already used vertices to keep it mostly connected
                const WEdge &x = e[rnd(0, i - 1)];
                a = rnd(0, 1) ? x.u : x.v;
                b = rnd(1, n);
            } else a = rnd(1, n), b = rnd(1, n);
            if (rng() & 1) swap(a, b);
            e.push_back({a, b, rnd(0, W)});
        }
        assert(postman_undirected(n, e) == brute(n, e, false));
        assert(postman_directed(n, e) == brute(n, e, true));
    }
    {  // timing: a cycle of 300 vertices plus 10 disjoint chords (20 odd vertices): Floyd n^3 and the 2^20 DP
        int n = 300;
        vector<WEdge> e;
        for (int v = 1; v <= n; ++v) e.push_back({v, v % n + 1, rnd(1, 1000000000)});
        for (int i = 0; i < 10; ++i) e.push_back({1 + 2 * i, 101 + 2 * i, rnd(1, 1000000000)});  // 20 odd vertices
        long long r = postman_undirected(n, e);
        assert(r > 0);
    }
    cout << "chinese-postman: all tests passed\n";
    return 0;
}
