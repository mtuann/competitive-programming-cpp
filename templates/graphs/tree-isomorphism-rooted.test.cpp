// Stress test: TreeCanon (rooted tree isomorphism) against a brute force over all vertex permutations that fix
// the roots (n <= 7), on random pairs of rooted trees (half of them relabelled copies, so YES occurs often).
// Also checks: every leaf has id 0 when it is met first, equal subtree ids inside one tree mean isomorphic
// subtrees (brute force again), relabelling never changes the root id, and a path of 2 * 10^5 vertices
// (the deepest tree) runs without recursion.
#define main template_demo_main
#include "tree-isomorphism-rooted.cpp"
#undef main

#include <cassert>
#include <numeric>
#include <random>
#include <set>

mt19937 rng(20261203);

vector<vector<int>> random_tree(int n) {  // vertices 1..n, parent of i is in 1..i-1
    vector<vector<int>> g(n + 1);
    for (int i = 2; i <= n; ++i) {
        int p = rng() % 3 == 0 ? i - 1 : 1 + rng() % (i - 1);
        g[p].push_back(i), g[i].push_back(p);
    }
    return g;
}

// relabel by a random permutation that keeps `root` at label `root`; adjacency lists are shuffled too
vector<vector<int>> relabel(const vector<vector<int>>& g, int root) {
    int n = (int)g.size() - 1;
    vector<int> p(n + 1);
    iota(p.begin(), p.end(), 0);
    shuffle(p.begin() + 1, p.end(), rng);
    for (int v = 1; v <= n; ++v)
        if (p[v] == root) swap(p[v], p[root]);
    vector<vector<int>> h(n + 1);
    for (int u = 1; u <= n; ++u)
        for (int v : g[u]) h[p[u]].push_back(p[v]);
    for (auto& l : h) shuffle(l.begin(), l.end(), rng);
    return h;
}

// brute force: is there a bijection of 1..n with ra -> rb that maps the edge set of a onto that of b?
bool brute(const vector<vector<int>>& a, int ra, const vector<vector<int>>& b, int rb) {
    int n = (int)a.size() - 1;
    set<pair<int, int>> eb;
    for (int u = 1; u <= n; ++u)
        for (int v : b[u]) eb.insert({u, v});
    vector<int> p(n + 1);
    iota(p.begin(), p.end(), 0);
    do {
        if (p[ra] != rb) continue;
        bool ok = true;
        for (int u = 1; u <= n && ok; ++u)
            for (int v : a[u]) ok = ok && eb.count({p[u], p[v]});
        if (ok) return true;
    } while (next_permutation(p.begin() + 1, p.end()));
    return false;
}

// the subtree of v in g rooted at root, as its own tree with v = vertex 1
vector<vector<int>> subtree(const vector<vector<int>>& g, int root, int v) {
    int n = (int)g.size() - 1;
    vector<int> par(n + 1, 0), order = {root};
    for (int i = 0; i < (int)order.size(); ++i)
        for (int w : g[order[i]])
            if (w != par[order[i]]) par[w] = order[i], order.push_back(w);
    vector<int> id(n + 1, 0), list = {v};
    id[v] = 1;
    for (int i = 0; i < (int)list.size(); ++i)
        for (int w : g[list[i]])
            if (w != par[list[i]]) id[w] = (int)list.size() + 1, list.push_back(w);
    vector<vector<int>> s(list.size() + 1);
    for (int x : list)
        for (int w : g[x])
            if (w != par[x]) s[id[x]].push_back(id[w]), s[id[w]].push_back(id[x]);
    return s;
}

int main() {
    int yes = 0, no = 0;
    for (int round = 0; round < 3000; ++round) {
        int n = 1 + rng() % 7;
        auto a = random_tree(n);
        auto b = rng() % 2 ? relabel(a, 1) : random_tree(n);
        TreeCanon canon;
        int ta = canon.encode(a, 1);
        vector<int> type_a = canon.type;
        int tb = canon.encode(b, 1);
        bool expect = brute(a, 1, b, 1);
        assert((ta == tb) == expect);
        expect ? ++yes : ++no;
        // the first shape ever interned is a leaf (the deepest vertex comes first): id 0 = the empty list
        for (int v = 1; v <= n; ++v)
            if (type_a[v] == 0) assert(subtree(a, 1, v).size() == 2);
        // equal ids inside A <=> isomorphic subtrees
        for (int u = 1; u <= n; ++u)
            for (int v = u + 1; v <= n; ++v) {
                auto su = subtree(a, 1, u), sv = subtree(a, 1, v);
                bool iso = su.size() == sv.size() && brute(su, 1, sv, 1);
                assert((type_a[u] == type_a[v]) == iso);
            }
    }
    assert(yes > 500 && no > 500);
    // larger random trees: a relabelled copy always gets the same root id, a moved leaf usually not
    for (int round = 0; round < 200; ++round) {
        int n = 2 + rng() % 300;
        auto a = random_tree(n);
        TreeCanon canon;
        assert(canon.encode(a, 1) == canon.encode(relabel(a, 1), 1));
    }
    // a path of 2 * 10^5 vertices rooted at one end, and the same path relabelled: no recursion anywhere
    {
        int n = 200000;
        vector<vector<int>> path(n + 1);
        for (int i = 1; i < n; ++i) path[i].push_back(i + 1), path[i + 1].push_back(i);
        TreeCanon canon;
        int t1 = canon.encode(path, 1);
        assert(t1 == n - 1);  // n different shapes: a path of k vertices for k = 1..n
        assert(canon.encode(relabel(path, 1), 1) == t1);
        assert(canon.encode(path, n) == t1);           // rooted at the other end: the same rooted shape
        assert(canon.encode(path, n / 2) != t1);       // rooted in the middle: different
    }
    cout << "tree-isomorphism-rooted: ok (" << yes << " YES, " << no << " NO)\n";
    return 0;
}
