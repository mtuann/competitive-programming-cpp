// Stress test: both Eulerian structs vs exhaustive backtracking on random small multigraphs (parallel edges,
// self-loops, isolated vertices, several components). For every start s it checks path(s), cycle(s) and
// path() / cycle(): a returned walk must use every edge once (and be closed for cycle, start at s when s is
// given); an empty answer must mean that the backtracking finds no such walk. Ends with a cycle of 10^6 edges.
// Vertices are 1..n, as in the template.
#define main template_demo_main
#include "eulerian-path-cycle.cpp"
#undef main

#include <cassert>
#include <random>

static int N;
static vector<pair<int, int>> E;
static bool directedG;
static vector<char> usedE;

// Can we use all remaining edges starting from v, ending at `end` (0 = anywhere)?
static bool extend(int v, int left, int end) {
    if (left == 0) return end == 0 || v == end;
    for (int i = 0; i < (int)E.size(); ++i) {
        if (usedE[i]) continue;
        int to = -1;
        if (E[i].first == v) to = E[i].second;
        else if (!directedG && E[i].second == v) to = E[i].first;
        if (to == -1) continue;
        usedE[i] = 1;
        bool ok = extend(to, left - 1, end);
        usedE[i] = 0;
        if (ok) return true;
    }
    return false;
}

static bool exists(int s, bool closed) {
    usedE.assign(E.size(), 0);
    if (s) return extend(s, E.size(), closed ? s : 0);
    for (int v = 1; v <= N; ++v)
        if (extend(v, E.size(), closed ? v : 0)) return true;
    return false;
}

static void valid(const vector<int> &p, int s, bool closed) {
    assert(p.size() == E.size() + 1);
    if (s) assert(p[0] == s);
    if (closed) assert(p.front() == p.back());
    vector<char> used(E.size(), 0);
    for (size_t k = 0; k + 1 < p.size(); ++k) {
        bool found = false;
        for (int i = 0; i < (int)E.size() && !found; ++i) {
            if (used[i]) continue;
            auto [a, b] = E[i];
            if ((a == p[k] && b == p[k + 1]) || (!directedG && b == p[k] && a == p[k + 1])) used[i] = 1, found = true;
        }
        assert(found);
    }
}

template <class G> static void check(const G &g) {
    for (int s = 0; s <= N; ++s) {
        if (s && E.empty()) continue;
        vector<int> p = g.path(s), c = g.cycle(s);
        bool ep = exists(s, false), ec = exists(s, true);
        if (s == 0 && E.empty()) ep = ec = true;
        assert(ep == !p.empty());
        assert(ec == !c.empty());
        if (!p.empty()) valid(p, s, false);
        if (!c.empty()) valid(c, s, true);
    }
}

int main() {
    mt19937_64 rng(1691);
    for (int round = 0; round < 4000; ++round) {
        N = 1 + rng() % 5;
        int m = rng() % 8;
        directedG = round % 2;
        E.clear();
        if (rng() % 2) {  // a random closed or open walk, so Eulerian answers are common
            int v = 1 + rng() % N;
            for (int i = 0; i < m; ++i) {
                int w = 1 + rng() % N;
                E.push_back({v, w});
                v = w;
            }
            shuffle(E.begin(), E.end(), rng);
        } else {
            for (int i = 0; i < m; ++i) E.push_back({1 + (int)(rng() % N), 1 + (int)(rng() % N)});
        }
        if (directedG) {
            EulerDirected g(N);
            for (auto [a, b] : E) g.add_edge(a, b);
            check(g);
        } else {
            EulerUndirected g(N);
            for (auto [a, b] : E) g.add_edge(a, b);
            check(g);
        }
    }
    // a cycle of 10^6 edges, both kinds: Hierholzer's explicit stack holds the whole walk
    {
        int n = 1000000;
        EulerUndirected u(n);
        EulerDirected d(n);
        for (int v = 1; v <= n; ++v) u.add_edge(v, v % n + 1), d.add_edge(v, v % n + 1);
        assert((int)u.cycle(1).size() == n + 1);
        assert((int)d.cycle(1).size() == n + 1);
    }
    cout << "ok\n";
    return 0;
}
