// Stress test for majority-equality-queries.cpp.
//  1. Every partition of n = 0..10 items into classes (restricted growth strings, so every labelled assignment
//     up to renaming): majority_by_equality returns an item of the class with more than n/2 items, or -1 when
//     there is none, and calls same() at most 3n/2 times.
//  2. The odd-set trap: on classes 1 0 0 the first pair cancels and only the spare 0 is left; it must win.
//  3. Random n up to 3000 with planted majorities, exact halves and many classes: same checks.
//  4. same_side on random weighted trees: for a root s, a vertex m != s at distance r and two leaves x1, x2 below
//     m, the test says "same piece of the tree without m" exactly when x1 and x2 are below the same child of m.
#define main template_demo_main
#include "majority-equality-queries.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <functional>
#include <random>

mt19937 trng(20261204);
int irand(int lo, int hi) { return uniform_int_distribution<int>(lo, hi)(trng); }

void check(const vector<int>& cls) {
    int n = (int)cls.size();
    long long queries = 0;
    int got = majority_by_equality(n, [&](int i, int j) {
        assert(0 <= i && i < n && 0 <= j && j < n);
        ++queries;
        return cls[i] == cls[j];
    });
    int major = -1;  // brute force: count every class
    vector<int> cnt(n + 1, 0);
    for (int c : cls) ++cnt[c];
    for (int c = 0; c <= n; ++c)
        if (2 * cnt[c] > n) major = c;
    if (major == -1) assert(got == -1);
    else assert(got != -1 && cls[got] == major);
    assert(2 * queries <= 3LL * n);
}

void all_partitions(vector<int>& cls, int pos, int n, int used) {
    if (pos == n) {
        check(cls);
        return;
    }
    for (int c = 0; c <= used; ++c) {
        cls[pos] = c;
        all_partitions(cls, pos + 1, n, max(used, c + 1));
    }
}

void test_same_side() {
    for (int iter = 0; iter < 400; ++iter) {
        int n = irand(2, 40);
        vector<vector<pair<int, int>>> g(n);
        for (int v = 1; v < n; ++v) {
            int p = irand(0, v - 1), w = irand(1, 10);
            g[p].push_back({v, w});
            g[v].push_back({p, w});
        }
        vector<vector<long long>> d(n, vector<long long>(n));
        for (int src = 0; src < n; ++src) {
            function<void(int, int, long long)> dfs = [&](int v, int par, long long dist) {
                d[src][v] = dist;
                for (auto [u, w] : g[v])
                    if (u != par) dfs(u, v, dist + w);
            };
            dfs(src, -1, 0);
        }
        int s = irand(0, n - 1), m = irand(0, n - 1);
        if (m == s) continue;
        // root at s: parent, and for every vertex below m the child of m it hangs from
        vector<int> par(n, -1), branch(n, -1);
        function<void(int, int, int)> dfs = [&](int v, int p, int br) {
            par[v] = p;
            branch[v] = br;
            for (auto [u, w] : g[v])
                if (u != p) dfs(u, v, v == m ? u : br);
        };
        dfs(s, -1, -1);
        vector<int> below;
        for (int v = 0; v < n; ++v)
            if (branch[v] != -1 && g[v].size() == 1) below.push_back(v);  // leaves strictly below m
        long long r = d[s][m];
        for (int x1 : below)
            for (int x2 : below)
                assert(same_side(d[s][x1], d[s][x2], d[x1][x2], r) == (branch[x1] == branch[x2]));
    }
}

int main() {
    for (int n = 0; n <= 10; ++n) {
        vector<int> cls(n);
        all_partitions(cls, 0, n, 0);
    }
    check({1, 0, 0});
    check({0, 1, 0});
    check({0, 0, 1});
    for (int iter = 0; iter < 3000; ++iter) {
        int n = irand(1, iter < 2500 ? 60 : 3000);
        int kinds = irand(1, n);
        vector<int> cls(n);
        int shape = irand(0, 3);
        int planted = irand(0, kinds - 1);
        int share = shape == 0 ? n / 2 + 1 : shape == 1 ? n / 2 : irand(0, n);  // just a majority, a tie, any
        for (int i = 0; i < n; ++i) cls[i] = i < share ? planted : irand(0, kinds - 1);
        if (shape == 3) shuffle(cls.begin(), cls.end(), trng);
        else if (irand(0, 1)) shuffle(cls.begin(), cls.end(), trng);
        check(cls);
    }
    test_same_side();
    cout << "majority-equality-queries: all tests passed\n";
    return 0;
}
