// Problem: E. Lucky Country
// Judge: Codeforces
// Source URL: https://codeforces.com/problemset/problem/95/E
// Topic: complexity and hardness, subset sum over few distinct sizes (grouped bounded knapsack)
// Idea: only the component sizes matter. Joining k regions costs k - 1 roads, so the answer is
//   (fewest components whose sizes add up to a lucky number) - 1. The sizes add up to n, so at most about
//   sqrt(2n) distinct sizes occur; split the cnt copies of each size into chunks 1, 2, 4, ..., rest and run a
//   0/1 "fewest components to reach sum w" DP over the chunks: O(n * sum of log(cnt + 1)) = O(n sqrt n).
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/advanced/complexity-and-hardness/luckycountry/

#include <algorithm>
#include <iostream>
#include <numeric>
#include <vector>

using namespace std;

struct DSU {
    vector<int> p, sz;
    explicit DSU(int n) : p(n + 1), sz(n + 1, 1) { iota(p.begin(), p.end(), 0); }
    int find(int x) {
        while (p[x] != x) x = p[x] = p[p[x]];
        return x;
    }
    void unite(int a, int b) {
        a = find(a), b = find(b);
        if (a == b) return;
        if (sz[a] < sz[b]) swap(a, b);
        p[b] = a;
        sz[a] += sz[b];
    }
};

bool lucky(int x) {
    for (; x > 0; x /= 10)
        if (x % 10 != 4 && x % 10 != 7) return false;
    return true;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, m;
    cin >> n >> m;
    DSU dsu(n);
    for (int i = 0; i < m; ++i) {
        int u, v;
        cin >> u >> v;
        dsu.unite(u, v);
    }

    vector<int> cnt(n + 1, 0);  // cnt[s] = number of regions of size s
    for (int v = 1; v <= n; ++v)
        if (dsu.find(v) == v) ++cnt[dsu.sz[v]];

    const int INF = 1e9;
    vector<int> dp(n + 1, INF);  // dp[w] = fewest regions with total size w
    dp[0] = 0;
    for (int s = 1; s <= n; ++s) {
        int c = cnt[s];
        for (int k = 1; c > 0; k *= 2) {
            int take = min(k, c);  // one chunk: take regions of size s at once
            c -= take;
            int weight = take * s;
            for (int w = n; w >= weight; --w)
                if (dp[w - weight] + take < dp[w]) dp[w] = dp[w - weight] + take;
        }
    }

    int best = INF;
    for (int w = 1; w <= n; ++w)
        if (lucky(w)) best = min(best, dp[w]);
    cout << (best == INF ? -1 : best - 1) << '\n';
    return 0;
}
