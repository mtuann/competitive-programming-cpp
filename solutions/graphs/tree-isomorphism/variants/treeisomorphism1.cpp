// Problem: Tree Isomorphism I
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1700
// Topic: rooted tree isomorphism by subtree hashing (variant of the canonical-id solution)
// Idea: give every rooted subtree the hash h(v) = 1 + sum over children c of mix(h(c)) modulo 2^64, where mix is the
// splitmix64 finalizer xored with a random salt fixed at start-up. The sum ignores child order, so isomorphic subtrees
// get equal hashes; different shapes collide only with tiny probability (a Monte Carlo answer, unlike the dictionary
// of canonical ids). Children before parents: reverse BFS order, no recursion. Vertices 1..n read directly.
// O(n) per test, sum of n <= 10^5.

#include <chrono>
#include <cstdint>
#include <iostream>
#include <vector>

using namespace std;

static const uint64_t SALT = chrono::steady_clock::now().time_since_epoch().count() * 0x9E3779B97F4A7C15ULL;

uint64_t mix(uint64_t x) {  // splitmix64 finalizer: a strong bijective scramble of 64-bit values
    x ^= SALT;
    x += 0x9E3779B97F4A7C15ULL;
    x = (x ^ (x >> 30)) * 0xBF58476D1CE4E5B9ULL;
    x = (x ^ (x >> 27)) * 0x94D049BB133111EBULL;
    return x ^ (x >> 31);
}

uint64_t root_hash(const vector<vector<int>>& g, int root) {
    int n = static_cast<int>(g.size()) - 1;
    vector<int> order = {root}, parent(n + 1, 0);
    parent[root] = -1;
    for (size_t i = 0; i < order.size(); ++i)
        for (int v : g[order[i]])
            if (v != parent[order[i]]) parent[v] = order[i], order.push_back(v);
    vector<uint64_t> h(n + 1, 1);  // 1 + (empty sum) for a leaf
    for (int i = n - 1; i > 0; --i) {  // reverse BFS order: every child before its parent
        int v = order[i];
        h[parent[v]] += mix(h[v]);
    }
    return h[root];
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int t;
    cin >> t;
    while (t--) {
        int n;
        cin >> n;
        vector<vector<int>> a(n + 1), b(n + 1);
        for (auto* g : {&a, &b})
            for (int i = 0; i < n - 1; ++i) {
                int u, v;
                cin >> u >> v;
                (*g)[u].push_back(v);
                (*g)[v].push_back(u);
            }
        cout << (root_hash(a, 1) == root_hash(b, 1) ? "YES" : "NO") << '\n';
    }
    return 0;
}
