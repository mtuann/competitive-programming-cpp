// Problem: Dynamic Tree Vertex Add Subtree Sum
// Judge: Library Checker
// Source URL: https://judge.yosupo.jp/problem/dynamic_tree_vertex_add_subtree_sum
// Topic: Euler tour tree (https://mtuann.github.io/competitive-programming-cpp/topics/graphs/euler-tour-tree/)
// Idea: templates/graphs/euler-tour-tree-subtree-sum.cpp unchanged. The input is 0-based: every vertex is shifted
// by one when it is read (token 0 is the template's empty token). "0 u v w x" = cut(u, v) then link(w, x);
// "1 p x" = add(p, x); "2 v p" = subtree_sum(v, p). Sums reach 4*10^14: long long.

#include <chrono>
#include <cstdint>
#include <cstdio>
#include <random>
#include <unordered_map>
#include <utility>
#include <vector>

using namespace std;

struct EulerTourTree {
    struct SplitMix {  // keyed hash: unordered_map with the default hash is easy to attack on hackable judges
        size_t operator()(uint64_t x) const {
            static const uint64_t seed = chrono::steady_clock::now().time_since_epoch().count();
            x += seed + 0x9e3779b97f4a7c15ULL;
            x = (x ^ (x >> 30)) * 0xbf58476d1ce4e5b9ULL;
            x = (x ^ (x >> 27)) * 0x94d049bb133111ebULL;
            return x ^ (x >> 31);
        }
    };
    int n;
    vector<int> L, R, P, sz;
    vector<uint32_t> pri;
    vector<long long> val, sum;
    vector<int> free_arcs;
    unordered_map<uint64_t, int, SplitMix> arc;  // (u, v) -> the token of the arc u -> v
    mt19937 rng{(uint32_t)chrono::steady_clock::now().time_since_epoch().count()};

    explicit EulerTourTree(int n_) : n(n_) {
        for (int x = 0; x <= n; ++x) new_token();  // token 0 = empty, tokens 1..n = vertices
        sz[0] = 0;
        arc.reserve(4 * n + 4);
    }

    int new_token() {
        int x;
        if (!free_arcs.empty()) x = free_arcs.back(), free_arcs.pop_back();
        else x = (int)L.size(), L.push_back(0), R.push_back(0), P.push_back(0), sz.push_back(1),
             pri.push_back(0), val.push_back(0), sum.push_back(0);
        L[x] = R[x] = P[x] = 0, sz[x] = 1, pri[x] = rng(), val[x] = sum[x] = 0;
        return x;
    }
    static uint64_t key(int u, int v) { return (uint64_t)u << 32 | (uint32_t)v; }

    void pull(int x) {
        sz[x] = 1 + sz[L[x]] + sz[R[x]];
        sum[x] = val[x] + sum[L[x]] + sum[R[x]];
    }
    // first k tokens of the tour t, and the rest; both results are roots (P = 0)
    pair<int, int> split(int t, int k) {
        if (!t) return {0, 0};
        if (sz[L[t]] >= k) {
            auto [a, b] = split(L[t], k);
            L[t] = b;
            if (b) P[b] = t;
            pull(t), P[t] = 0;
            return {a, t};
        }
        auto [a, b] = split(R[t], k - sz[L[t]] - 1);
        R[t] = a;
        if (a) P[a] = t;
        pull(t), P[t] = 0;
        return {t, b};
    }
    int merge(int a, int b) {
        if (!a || !b) {
            int r = a ? a : b;
            if (r) P[r] = 0;
            return r;
        }
        if (pri[a] > pri[b]) {
            R[a] = merge(R[a], b), P[R[a]] = a, pull(a);
            return a;
        }
        L[b] = merge(a, L[b]), P[L[b]] = b, pull(b);
        return b;
    }
    int root(int x) const {
        while (P[x]) x = P[x];
        return x;
    }
    int index(int x) const {  // position of token x in its tour, from 0
        int k = sz[L[x]];
        for (; P[x]; x = P[x])
            if (R[P[x]] == x) k += sz[L[P[x]]] + 1;
        return k;
    }
    long long before(int x) const {  // sum of the tokens before x in its tour
        long long s = sum[L[x]];
        for (; P[x]; x = P[x])
            if (R[P[x]] == x) s += sum[L[P[x]]] + val[P[x]];
        return s;
    }

    void reroot(int u) {  // rotate the tour of u so that it starts at u's token
        auto [a, b] = split(root(u), index(u));
        merge(b, a);
    }
    bool connected(int u, int v) const { return root(u) == root(v); }
    bool link(int u, int v) {
        if (connected(u, v)) return false;  // also u == v
        reroot(u), reroot(v);
        int uv = new_token(), vu = new_token();
        arc[key(u, v)] = uv, arc[key(v, u)] = vu;
        merge(merge(root(u), uv), merge(root(v), vu));  // tour(u) u->v tour(v) v->u
        return true;
    }
    bool cut(int u, int v) {
        auto it = arc.find(key(u, v));
        if (it == arc.end()) return false;
        int a = it->second, b = arc[key(v, u)];
        int i = index(a), j = index(b);
        if (i > j) swap(a, b), swap(i, j);
        auto [x, rest] = split(root(a), i);  // x | a y b | z  ->  tours y and x z
        auto [mid, z] = split(rest, j - i + 1);
        auto [a1, yb] = split(mid, 1);
        auto [y, b1] = split(yb, j - i - 1);
        merge(x, z);  // the rest of the tour, still in cyclic order
        (void)y;
        free_arcs.push_back(a1), free_arcs.push_back(b1);
        arc.erase(key(u, v)), arc.erase(key(v, u));
        return true;
    }
    void add(int u, long long x) {
        val[u] += x;
        for (int y = u; y; y = P[y]) sum[y] += x;
    }
    long long subtree_sum(int v, int p) {  // v's side of the edge (v, p)
        int a = arc.at(key(p, v)), b = arc.at(key(v, p));
        long long between = before(b) - before(a);  // arcs hold 0
        return index(a) < index(b) ? between : sum[root(a)] + between;  // between < 0 when b comes first
    }
    long long component_sum(int u) const { return sum[root(u)]; }
    int component_size(int u) const { return (sz[root(u)] + 2) / 3; }  // k vertices, 2(k - 1) arcs
};

int main() {
    int n, q;
    if (scanf("%d %d", &n, &q) != 2) return 0;
    EulerTourTree ett(n);
    for (int i = 1; i <= n; ++i) {
        long long a;
        scanf("%lld", &a);
        ett.add(i, a);
    }
    for (int i = 0; i + 1 < n; ++i) {
        int u, v;
        scanf("%d %d", &u, &v);
        ett.link(u + 1, v + 1);  // the one conversion: input vertex u is token u + 1
    }
    while (q--) {
        int type;
        scanf("%d", &type);
        if (type == 0) {
            int u, v, w, x;
            scanf("%d %d %d %d", &u, &v, &w, &x);
            ett.cut(u + 1, v + 1);
            ett.link(w + 1, x + 1);
        } else if (type == 1) {
            int p;
            long long x;
            scanf("%d %lld", &p, &x);
            ett.add(p + 1, x);
        } else {
            int v, p;
            scanf("%d %d", &v, &p);
            printf("%lld\n", ett.subtree_sum(v + 1, p + 1));
        }
    }
    return 0;
}
