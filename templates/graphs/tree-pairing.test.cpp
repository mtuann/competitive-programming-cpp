// Stress test for pair_marked. Vertices are 1..n.
// 1. Random small graphs (also disconnected, with parallel edges): ok iff every component has an even number of marked
//    vertices; the paths pair every marked vertex of an even component exactly once, walk along graph edges, are
//    pairwise edge-disjoint and use exactly the tree edges with used = 1; used = odd subtree parity (recursive check);
//    over all 2^(n-1) subsets of tree edges, the used set is the ONLY one whose degrees are odd exactly at the marked
//    vertices (the unique T-join of a tree), so no pairing by tree paths uses fewer edges.
// 2. EGOI 2022 Social Engineering on tiny graphs: an exhaustive game search agrees with "Maria (vertex 1) wins iff some
//    component of G - 1 has an odd number of neighbors of 1"; on larger graphs the path strategy is played against a
//    random Maria and every move is checked to be legal until she resigns.
// 3. A path of 10^6 vertices with every vertex marked, and a star.
#define main template_demo_main
#include "tree-pairing.cpp"
#undef main

#include <cassert>
#include <map>
#include <random>
#include <set>

static mt19937 rng(20261204);

static vector<int> comp_of(const vector<vector<int>> &adj) {
    int n = (int)adj.size() - 1, c = 0;
    vector<int> comp(n + 1, 0);
    for (int s = 1; s <= n; ++s) {
        if (comp[s]) continue;
        comp[s] = ++c;
        vector<int> st = {s};
        while (!st.empty()) {
            int u = st.back();
            st.pop_back();
            for (int v : adj[u])
                if (!comp[v]) comp[v] = c, st.push_back(v);
        }
    }
    return comp;
}

static vector<vector<int>> kids;
static vector<char> mk;
static vector<int> odd;
static int parity(int u) {
    int s = mk[u];
    for (int v : kids[u]) s ^= parity(v);
    return odd[u] = s;
}

static void check(const vector<vector<int>> &adj, const vector<char> &marked) {
    int n = (int)adj.size() - 1;
    PathPairing r = pair_marked(adj, marked);
    vector<int> comp = comp_of(adj);
    map<int, int> cnt;
    for (int v = 1; v <= n; ++v) cnt[comp[v]] += marked[v];
    bool even = true;
    for (auto &kv : cnt) even = even && kv.second % 2 == 0;
    assert(r.ok == even);
    // the forest: parent edges are graph edges, one root per component
    multiset<pair<int, int>> graph_edges;
    for (int u = 1; u <= n; ++u)
        for (int v : adj[u]) graph_edges.insert({u, v});
    kids.assign(n + 1, {});
    for (int v = 1; v <= n; ++v)
        if (r.parent[v]) {
            assert(graph_edges.count({v, r.parent[v]}));
            kids[r.parent[v]].push_back(v);
        }
    mk = marked;
    odd.assign(n + 1, 0);
    for (int v = 1; v <= n; ++v)
        if (!r.parent[v]) parity(v);
    for (int v = 1; v <= n; ++v)
        if (r.parent[v]) assert(r.used[v] == odd[v]);
    // the paths
    vector<int> hits(n + 1, 0);
    set<pair<int, int>> on_path;
    int total = 0;
    for (const vector<int> &p : r.paths) {
        assert(p.size() >= 2 && p.front() != p.back());
        assert(marked[p.front()] && marked[p.back()]);
        ++hits[p.front()], ++hits[p.back()];
        for (size_t i = 0; i + 1 < p.size(); ++i) {
            int a = p[i], b = p[i + 1];
            assert(r.parent[a] == b || r.parent[b] == a);  // a tree edge
            int low = r.parent[a] == b ? a : b;
            assert(r.used[low]);
            assert(on_path.insert({low, r.parent[low]}).second);  // edge-disjoint
            ++total;
        }
    }
    int used_cnt = 0;
    for (int v = 1; v <= n; ++v) used_cnt += r.used[v];
    if (even) assert(total == used_cnt);  // odd components also use the chain of their leftover vertex to the root
    for (int v = 1; v <= n; ++v) {
        if (!marked[v]) assert(hits[v] == 0);
        else if (cnt[comp[v]] % 2 == 0) assert(hits[v] == 1);
        else assert(hits[v] <= 1);
    }
    if (!even) return;
    // uniqueness / minimality over all subsets of tree edges
    vector<int> low;
    for (int v = 1; v <= n; ++v)
        if (r.parent[v]) low.push_back(v);
    int t = (int)low.size(), found = 0;
    for (int mask = 0; mask < (1 << t); ++mask) {
        vector<int> deg(n + 1, 0);
        for (int i = 0; i < t; ++i)
            if (mask >> i & 1) deg[low[i]] ^= 1, deg[r.parent[low[i]]] ^= 1;
        bool good = true;
        for (int v = 1; v <= n; ++v) good = good && deg[v] == marked[v];
        if (!good) continue;
        ++found;
        for (int i = 0; i < t; ++i) assert((mask >> i & 1) == r.used[low[i]]);
    }
    assert(found == 1);
}

// ---- EGOI 2022 Social Engineering ----
struct Game {
    int n;
    vector<pair<int, int>> e;
    map<pair<int, int>, bool> memo;
    // true iff the player to move at vertex `at` (Maria if at == 1, the team otherwise) wins
    bool win(int at, int usedmask) {
        auto key = make_pair(at, usedmask);
        auto it = memo.find(key);
        if (it != memo.end()) return it->second;
        bool res = false;
        for (int i = 0; i < (int)e.size() && !res; ++i) {
            if (usedmask >> i & 1) continue;
            int to = e[i].first == at ? e[i].second : e[i].second == at ? e[i].first : 0;
            if (!to) continue;
            bool next_is_same_side = (at == 1) == (to == 1);  // team to team: the team moves again
            bool w = win(to, usedmask | 1 << i);
            res = next_is_same_side ? w : !w;
        }
        return memo[key] = res;
    }
};

static vector<pair<int, int>> random_connected(int n, int m) {
    set<pair<int, int>> s;
    for (int v = 2; v <= n; ++v) {
        int p = 1 + rng() % (v - 1);
        s.insert({p, v});
    }
    while ((int)s.size() < m) {
        int a = 1 + rng() % n, b = 1 + rng() % n;
        if (a == b) continue;
        if (a > b) swap(a, b);
        s.insert({a, b});
    }
    return vector<pair<int, int>>(s.begin(), s.end());
}

// The rule of the official solution, computed with pair_marked on G - 1.
static PathPairing egoi_plan(int n, const vector<pair<int, int>> &e) {
    vector<vector<int>> adj(n + 1);
    vector<char> special(n + 1, 0);
    for (auto [a, b] : e) {
        if (a == 1 || b == 1) {
            special[a == 1 ? b : a] = 1;
            continue;
        }
        adj[a].push_back(b);
        adj[b].push_back(a);
    }
    adj[1].clear();  // vertex 1 is isolated in G - 1; it is never marked
    return pair_marked(adj, special);
}

static void play(int n, const vector<pair<int, int>> &e) {
    PathPairing plan = egoi_plan(n, e);
    if (!plan.ok) return;
    vector<vector<int>> route(n + 1);  // route[s] = the path from special s to its partner
    for (const vector<int> &p : plan.paths) {
        route[p.front()] = p;
        route[p.back()] = vector<int>(p.rbegin(), p.rend());
    }
    set<pair<int, int>> left;
    for (auto [a, b] : e) left.insert({min(a, b), max(a, b)});
    auto take = [&](int a, int b) {
        auto it = left.find({min(a, b), max(a, b)});
        assert(it != left.end());  // a legal move
        left.erase(it);
    };
    while (true) {
        vector<int> opts;
        for (auto [a, b] : left)
            if (a == 1) opts.push_back(b);
        if (opts.empty()) break;  // Maria resigns
        int s = opts[rng() % opts.size()];
        take(1, s);
        const vector<int> &p = route[s];
        assert(!p.empty() && p.front() == s);
        for (size_t i = 0; i + 1 < p.size(); ++i) take(p[i], p[i + 1]);
        take(p.back(), 1);
    }
}

int main() {
    // the sample of the demo: a 4-cycle 1-2-3-4 with marked 1 and 3, then a disconnected odd case
    check({{}, {2, 4}, {1, 3}, {2, 4}, {3, 1}}, {0, 1, 0, 1, 0});
    check({{}, {2}, {1}, {}}, {0, 1, 0, 1});
    for (int round = 0; round < 3000; ++round) {
        int n = 1 + rng() % 10, m = rng() % 16;
        vector<vector<int>> adj(n + 1);
        for (int i = 0; i < m && n > 1; ++i) {
            int a = 1 + rng() % n, b = 1 + rng() % n;
            if (a == b) continue;
            adj[a].push_back(b), adj[b].push_back(a);  // parallel edges allowed
        }
        vector<char> marked(n + 1, 0);
        for (int v = 1; v <= n; ++v) marked[v] = rng() % 2;
        check(adj, marked);
    }
    // EGOI: exhaustive game vs the parity rule
    int games = 0, maria_wins = 0;
    for (int round = 0; round < 1500; ++round) {
        int n = 2 + rng() % 6;
        int maxm = min(n * (n - 1) / 2, 11);
        int m = n - 1 + rng() % (maxm - n + 2);
        Game g;
        g.n = n;
        g.e = random_connected(n, m);
        bool maria = g.win(1, 0);
        PathPairing plan = egoi_plan(n, g.e);
        assert(maria == !plan.ok);
        ++games, maria_wins += maria;
        play(n, g.e);
    }
    assert(maria_wins > 0 && maria_wins < games);
    // the two samples of the statement: Maria loses on the first graph, wins on the single edge
    assert(egoi_plan(5, {{1, 4}, {1, 5}, {2, 4}, {2, 5}, {2, 3}, {3, 5}}).ok);
    assert(!egoi_plan(2, {{1, 2}}).ok);
    for (int round = 0; round < 300; ++round) {
        int n = 2 + rng() % 60;
        int m = n - 1 + rng() % (2 * n);
        m = min(m, n * (n - 1) / 2);
        play(n, random_connected(n, m));
    }
    // a path of 10^6 vertices, all marked: pairs (1,2), (3,4), ...; every other edge is used
    int n = 1000000;
    vector<vector<int>> path(n + 1);
    for (int i = 1; i < n; ++i) path[i].push_back(i + 1), path[i + 1].push_back(i);
    PathPairing r = pair_marked(path, vector<char>(n + 1, 1));
    assert(r.ok && (int)r.paths.size() == n / 2);
    int cnt = 0;
    for (int v = 1; v <= n; ++v) cnt += r.used[v];
    assert(cnt == n / 2);
    // a star with center 1 and all leaves marked: leaves pair through the center, every edge used once
    vector<vector<int>> star(8);
    for (int v = 2; v <= 7; ++v) star[1].push_back(v), star[v].push_back(1);
    vector<char> leaves(8, 1);
    leaves[0] = leaves[1] = 0;
    check(star, leaves);
    cout << "tree-pairing: all tests passed\n";
    return 0;
}
