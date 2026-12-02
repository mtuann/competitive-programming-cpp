// Stress test: the iterative DFS template vs a recursive DFS on random graphs.
// Claim checked: with neighbours pushed in reverse and "skip if visited" on pop, the iterative
// order is exactly the preorder of the recursive DFS (same adjacency order), and it lists every
// vertex reachable from the source exactly once.
#define main template_demo_main
#include "dfs-iterative.cpp"
#undef main

#include <cassert>
#include <functional>
#include <random>
#include <set>
#include <sstream>
#include <utility>

static void check(int n, const vector<pair<int, int>> &e, int s) {
    ostringstream in;
    in << n << ' ' << e.size() << '\n';
    for (auto [a, b] : e) in << a << ' ' << b << '\n';
    in << s << '\n';
    istringstream fin(in.str());
    ostringstream fout;
    streambuf *oldIn = cin.rdbuf(fin.rdbuf()), *oldOut = cout.rdbuf(fout.rdbuf());
    template_demo_main();
    cin.rdbuf(oldIn);
    cout.rdbuf(oldOut);
    istringstream res(fout.str());
    vector<int> got;
    for (int x; res >> x;) got.push_back(x);
    vector<vector<int>> g(n);
    for (auto [a, b] : e) g[a].push_back(b), g[b].push_back(a);
    vector<int> seen(n, 0), want;
    function<void(int)> dfs = [&](int u) {
        seen[u] = 1;
        want.push_back(u);
        for (int v : g[u])
            if (!seen[v]) dfs(v);
    };
    dfs(s);
    assert(got == want);
}

int main() {
    check(1, {}, 0);
    check(3, {{1, 2}}, 0);                             // source isolated
    check(4, {{0, 1}, {1, 2}, {2, 0}, {2, 3}}, 0);     // a triangle: 0 is pushed twice
    check(8, {{0, 1}, {0, 2}, {1, 3}, {1, 4}, {2, 4}, {2, 5}, {4, 6}, {5, 7}, {6, 7}}, 0);
    mt19937 rng(20261203);
    for (int round = 0; round < 400; ++round) {
        int n = 1 + rng() % 12;
        set<pair<int, int>> used;
        vector<pair<int, int>> e;
        int m = rng() % (n * 2 + 1);
        for (int i = 0; i < m && n > 1; ++i) {
            int a = rng() % n, b = rng() % n;
            if (a == b || used.count({min(a, b), max(a, b)})) continue;
            used.insert({min(a, b), max(a, b)});
            e.push_back({a, b});
        }
        check(n, e, rng() % n);
    }
    // A long path: recursion-free traversal of 2e5 vertices.
    {
        int n = 200000;
        vector<pair<int, int>> e;
        for (int i = 0; i + 1 < n; ++i) e.push_back({i, i + 1});
        ostringstream in;
        in << n << ' ' << e.size() << '\n';
        for (auto [a, b] : e) in << a << ' ' << b << '\n';
        in << 0 << '\n';
        istringstream fin(in.str());
        ostringstream fout;
        streambuf *oldIn = cin.rdbuf(fin.rdbuf()), *oldOut = cout.rdbuf(fout.rdbuf());
        template_demo_main();
        cin.rdbuf(oldIn);
        cout.rdbuf(oldOut);
        istringstream res(fout.str());
        int cnt = 0, prev = -1;
        for (int x; res >> x; ++cnt) assert(x == prev + 1), prev = x;
        assert(cnt == n);
    }
    cout << "dfs-iterative: ok\n";
    return 0;
}
