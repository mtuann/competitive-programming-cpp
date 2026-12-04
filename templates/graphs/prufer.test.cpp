// Stress test: prufer_encode / prufer_decode / prufer_decode_heap against a quadratic simulation of the definition
// (remove the smallest leaf, write its neighbor) on random relabelled trees; decode(encode(T)) = T and
// encode(decode(c)) = c; every code of length n - 2 for n <= 7 decodes to a different tree (n^(n-2) trees, Cayley);
// the occurrence count of v is deg(v) - 1; the worked example of the topic page; paths and stars of 10^6 vertices.
#define main template_demo_main
#include "prufer.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <numeric>
#include <random>
#include <set>

using Edges = vector<pair<int, int>>;

static Edges normalized(Edges e) {
    for (auto& [a, b] : e)
        if (a > b) swap(a, b);
    sort(e.begin(), e.end());
    return e;
}

static vector<vector<int>> adjacency(int n, const Edges& e) {
    vector<vector<int>> adj(n + 1);
    for (auto [a, b] : e) adj[a].push_back(b), adj[b].push_back(a);
    return adj;
}

// The definition, O(n^2): n - 2 times, the smallest vertex of degree 1 is removed and its neighbor written.
static vector<int> slow_encode(int n, const Edges& e) {
    vector<set<int>> nb(n + 1);
    for (auto [a, b] : e) nb[a].insert(b), nb[b].insert(a);
    vector<int> code;
    for (int step = 0; step < n - 2; ++step) {
        int leaf = 1;
        while (nb[leaf].size() != 1) ++leaf;
        int x = *nb[leaf].begin();
        code.push_back(x);
        nb[x].erase(leaf);
        nb[leaf].clear();
    }
    return code;
}

static Edges random_tree(int n, mt19937& rng) {
    vector<int> lab(n);
    iota(lab.begin(), lab.end(), 1);
    shuffle(lab.begin(), lab.end(), rng);
    Edges e;
    for (int i = 1; i < n; ++i) {
        int p = (rng() % 3 == 0) ? i - 1 : rng() % i;  // a mix of long paths and bushy parts
        if (rng() % 2) e.push_back({lab[i], lab[p]});
        else e.push_back({lab[p], lab[i]});
    }
    return e;
}

static void check_tree(int n, const Edges& e) {
    vector<int> code = prufer_encode(adjacency(n, e));
    assert(code == slow_encode(n, e));
    assert(normalized(prufer_decode(code)) == normalized(e));
    assert(normalized(prufer_decode_heap(code)) == normalized(e));
    vector<int> occ(n + 1, 0), deg(n + 1, 0);
    for (int x : code) ++occ[x];
    for (auto [a, b] : e) ++deg[a], ++deg[b];
    for (int v = 1; v <= n; ++v) assert(occ[v] == deg[v] - 1);  // the degree fact
}

int main() {
    // the worked example: edges 1-3, 1-5, 2-5, 3-6, 3-7, 4-5, 4-8 -> code 5 3 3 1 5 4
    Edges ex = {{1, 3}, {1, 5}, {2, 5}, {3, 6}, {3, 7}, {4, 5}, {4, 8}};
    assert(prufer_encode(adjacency(8, ex)) == vector<int>({5, 3, 3, 1, 5, 4}));
    // the decoder lists the edges in removal order: leaves 2, 6, 7, 3, 1, 5 and finally 4-8
    assert(prufer_decode({5, 3, 3, 1, 5, 4}) == Edges({{2, 5}, {6, 3}, {7, 3}, {3, 1}, {1, 5}, {5, 4}, {4, 8}}));
    // CSES 1134 sample: 5 / 2 2 4 -> edges 1-2, 2-3, 2-4, 4-5
    assert(normalized(prufer_decode({2, 2, 4})) == Edges({{1, 2}, {2, 3}, {2, 4}, {4, 5}}));
    check_tree(2, {{2, 1}});
    check_tree(3, {{1, 3}, {3, 2}});
    check_tree(3, {{2, 1}, {2, 3}});

    // Cayley for n <= 7: all n^(n-2) codes decode to valid, pairwise different trees, and re-encode to themselves.
    for (int n = 2; n <= 7; ++n) {
        int total = 1;
        for (int i = 0; i < n - 2; ++i) total *= n;
        set<Edges> seen;
        for (int id = 0; id < total; ++id) {
            vector<int> code(n - 2);
            for (int i = 0, x = id; i < n - 2; ++i, x /= n) code[i] = x % n + 1;
            Edges e = normalized(prufer_decode(code));
            assert((int)e.size() == n - 1);
            // a tree: n - 1 edges and connected
            vector<int> comp(n + 1);
            iota(comp.begin(), comp.end(), 0);
            function<int(int)> find = [&](int x) { return comp[x] == x ? x : comp[x] = find(comp[x]); };
            for (auto [a, b] : e) {
                assert(a >= 1 && b <= n && a != b && find(a) != find(b));
                comp[find(a)] = find(b);
            }
            assert(e == normalized(prufer_decode_heap(code)));
            assert(prufer_encode(adjacency(n, e)) == code);
            seen.insert(e);
        }
        assert((int)seen.size() == total);
    }

    mt19937 rng(20261204);
    for (int round = 0; round < 3000; ++round) {
        int n = 2 + rng() % (round < 2000 ? 12 : 300);
        check_tree(n, random_tree(n, rng));
        vector<int> code(n - 2);
        for (int& x : code) x = 1 + rng() % n;
        assert(prufer_encode(adjacency(n, prufer_decode(code))) == code);
    }

    // large: a path 1-2-...-n (code 2 3 ... n-1), a star around 1 (code 1 1 ... 1), a path with decreasing labels
    int n = 1000000;
    Edges path;
    for (int i = 1; i < n; ++i) path.push_back({i, i + 1});
    vector<int> code = prufer_encode(adjacency(n, path));
    for (int i = 0; i < n - 2; ++i) assert(code[i] == i + 2);
    assert(normalized(prufer_decode(code)) == path);
    vector<int> ones(n - 2, 1);
    Edges star = prufer_decode(ones);
    for (auto [a, b] : star) assert(a == 1 || b == 1);
    vector<int> down(n - 2);
    for (int i = 0; i < n - 2; ++i) down[i] = n - 1 - i;  // code n-1 ... 2: the path 1, n-1, n-2, ..., 2, n (every new leaf is below ptr)
    assert(prufer_encode(adjacency(n, prufer_decode(down))) == down);
    assert(normalized(prufer_decode_heap(down)) == normalized(prufer_decode(down)));
    return 0;
}
