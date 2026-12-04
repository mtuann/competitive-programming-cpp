// Stress test for k-shortest-walks-eppstein.cpp against two brute forces on random graphs with up to 6 vertices and
// 9 edges (parallel edges, self-loops, s == t and unreachable t included):
//   (a) Dijkstra that lets every vertex be popped up to k times (any weights >= 0, zero-weight cycles included);
//   (b) with weights >= 1: a DFS that lists every walk of length <= C (at most C edges), so the template's answers that
//       are <= C must be exactly the smallest walk lengths, with multiplicity.
// Also: the page's worked example, the Library Checker sample, a 3 * 10^5 cycle (lengths near 9 * 10^17, no overflow)
// and a star with 10^5 parallel edges (deep heaps, no recursion trouble).
#define main template_demo_main
#include "k-shortest-walks-eppstein.cpp"
#undef main

#include <cassert>
#include <random>

struct E {
    int u, v;
    long long w;
};

vector<long long> brute_pop_k(int n, const vector<E> &es, int s, int t, int k) {
    vector<vector<pair<int, long long>>> adj(n + 1);
    for (auto &e : es) adj[e.u].push_back({e.v, e.w});
    vector<int> cnt(n + 1, 0);
    vector<long long> out;
    priority_queue<pair<long long, int>, vector<pair<long long, int>>, greater<>> pq;
    pq.push({0, s});
    while (!pq.empty() && static_cast<int>(out.size()) < k) {
        auto [dv, v] = pq.top();
        pq.pop();
        if (cnt[v] >= k) continue;
        ++cnt[v];
        if (v == t) out.push_back(dv);
        for (auto [to, w] : adj[v]) pq.push({dv + w, to});
    }
    return out;
}

void walks_up_to(int v, long long len, long long C, int t, const vector<vector<pair<int, long long>>> &adj, vector<long long> &out) {
    if (v == t) out.push_back(len);
    for (auto [to, w] : adj[v])
        if (len + w <= C) walks_up_to(to, len + w, C, t, adj, out);
}

vector<long long> run(int n, const vector<E> &es, int s, int t, int k) {
    KShortestWalks g(n);
    for (auto &e : es) g.add_edge(e.u, e.v, e.w);
    return g.solve(s, t, k);
}

int main() {
    // the worked example of the page (s = 1, t = 5)
    {
        vector<E> es = {{1, 2, 1}, {1, 3, 3}, {2, 3, 1}, {2, 4, 3}, {3, 4, 1}, {3, 5, 5}, {4, 5, 2}, {4, 2, 1}};
        vector<long long> got = run(5, es, 1, 5, 8);
        assert((got == vector<long long>{5, 6, 6, 7, 8, 8, 9, 9}));
        assert(got == brute_pop_k(5, es, 1, 5, 8));
    }
    // Library Checker sample, shifted to 1-based: 2 2 3 then no more walks
    {
        vector<E> es = {{1, 2, 1}, {2, 3, 1}, {3, 4, 1}, {1, 3, 1}, {2, 4, 1}};
        assert((run(4, es, 1, 4, 5) == vector<long long>{2, 2, 3}));
    }
    mt19937_64 rng(20261203);
    auto rnd = [&](long long lo, long long hi) { return lo + static_cast<long long>(rng() % static_cast<unsigned long long>(hi - lo + 1)); };
    for (int it = 0; it < 6000; ++it) {
        int n = static_cast<int>(rnd(1, 6));
        int m = static_cast<int>(rnd(0, 9));
        bool positive = it % 2 == 0;
        vector<E> es;
        for (int i = 0; i < m; ++i) es.push_back({static_cast<int>(rnd(1, n)), static_cast<int>(rnd(1, n)), positive ? rnd(1, 4) : rnd(0, 3)});
        int s = static_cast<int>(rnd(1, n)), t = static_cast<int>(rnd(1, n));
        int k = static_cast<int>(rnd(1, 30));
        vector<long long> got = run(n, es, s, t, k);
        assert(static_cast<int>(got.size()) <= k);
        assert(is_sorted(got.begin(), got.end()));
        assert(got == brute_pop_k(n, es, s, t, k));
        if (positive) {
            vector<vector<pair<int, long long>>> adj(n + 1);
            for (auto &e : es) adj[e.u].push_back({e.v, e.w});
            const long long C = 9;
            vector<long long> all;
            walks_up_to(s, 0, C, t, adj, all);
            sort(all.begin(), all.end());
            size_t i = 0;
            for (; i < got.size() && got[i] <= C; ++i) assert(i < all.size() && got[i] == all[i]);
            // fewer than k answers <= C means every walk of length <= C was listed
            if (got.size() < static_cast<size_t>(k) || got.back() > C) assert(i == all.size());
        }
    }
    // a cycle of 3 * 10^5 vertices, weight 10^7: the K-th walk winds K - 1 times (Library Checker's loop test)
    {
        int n = 300000, k = 300000;
        KShortestWalks g(n);
        for (int i = 1; i <= n; ++i) g.add_edge(i, i % n + 1, 10000000);
        vector<long long> got = g.solve(1, n, k);
        assert(static_cast<int>(got.size()) == k);
        for (int j = 0; j < k; ++j) assert(got[j] == (static_cast<long long>(n - 1) + static_cast<long long>(j) * n) * 10000000LL);
        assert(got.back() == 899999999990000000LL);
    }
    // 10^5 parallel edges 1 -> 2 with weights 1..10^5, then 2 -> 3: answer j is j + 1
    {
        int m = 100000;
        KShortestWalks g(3);
        for (int i = 1; i <= m; ++i) g.add_edge(1, 2, i);
        g.add_edge(2, 3, 1);
        vector<long long> got = g.solve(1, 3, m + 5);
        assert(static_cast<int>(got.size()) == m);
        for (int j = 0; j < m; ++j) assert(got[j] == j + 2);
    }
    puts("k-shortest-walks-eppstein: all tests passed");
}
