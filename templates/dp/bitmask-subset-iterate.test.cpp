// Stress test: hamiltonian_paths / min_tour / min_assignment / best_partition vs permutations and set partitions.
#define main template_demo_main
#include "bitmask-subset-iterate.cpp"
#undef main

#include <cassert>
#include <numeric>
#include <random>

// Routes s -> t through every vertex once: try every order of the other vertices.
ll brute_paths(const vector<vector<int>> &cnt, int s, int t) {
    int n = cnt.size();
    if (n == 1) return s == t;
    vector<int> mid;
    for (int v = 0; v < n; ++v)
        if (v != s && v != t) mid.push_back(v);
    if (s == t) return 0;
    ll total = 0;
    do {
        ll ways = 1;
        int prev = s;
        for (int v : mid) ways = ways * cnt[prev][v] % MOD, prev = v;
        ways = ways * cnt[prev][t] % MOD;
        total = (total + ways) % MOD;
    } while (next_permutation(mid.begin(), mid.end()));
    return total;
}

ll brute_tour(const vector<vector<ll>> &d) {
    int n = d.size();
    if (n == 1) return 0;
    vector<int> p(n - 1);
    iota(p.begin(), p.end(), 1);
    ll best = INF;
    do {
        ll c = 0;
        int prev = 0;
        bool ok = true;
        for (int v : p) {
            if (d[prev][v] >= INF) ok = false;
            else c += d[prev][v];
            prev = v;
        }
        if (d[prev][0] >= INF) ok = false;
        else c += d[prev][0];
        if (ok) best = min(best, c);
    } while (next_permutation(p.begin(), p.end()));
    return best;
}

ll brute_assign(const vector<vector<ll>> &cost) {
    int n = cost.size();
    vector<int> p(n);
    iota(p.begin(), p.end(), 0);
    ll best = INF;
    do {
        ll c = 0;
        for (int k = 0; k < n; ++k) c += cost[k][p[k]];
        best = min(best, c);
    } while (next_permutation(p.begin(), p.end()));
    return best;
}

// Every set partition of items 0..n-1 (item i joins an existing group or opens a new one).
ll brute_part(const vector<ll> &value, int n, int i, vector<int> &groups) {
    if (i == n) {
        ll s = 0;
        for (int g : groups) s += value[g];
        return s;
    }
    ll best = -INF;
    for (size_t g = 0; g < groups.size(); ++g) {  // by index: the recursion may grow the vector
        groups[g] |= 1 << i;
        best = max(best, brute_part(value, n, i + 1, groups));
        groups[g] ^= 1 << i;
    }
    groups.push_back(1 << i);
    best = max(best, brute_part(value, n, i + 1, groups));
    groups.pop_back();
    return best;
}

int main() {
    // The worked example of the page: 3 routes 1 -> 4, 2 ending at city 3, 1 ending at city 2.
    {
        vector<vector<int>> cnt(4, vector<int>(4, 0));
        int edges[][2] = {{1, 2}, {1, 2}, {1, 3}, {2, 3}, {3, 2}, {2, 4}, {3, 4}, {1, 4}, {4, 3}};
        for (auto &e : edges) cnt[e[0] - 1][e[1] - 1]++;
        auto dp = hamiltonian_paths(cnt, 0);
        assert(dp[15][3] == 3 && dp[15][2] == 2 && dp[15][1] == 1 && dp[15][0] == 0);
        assert(dp[3][1] == 2 && dp[7][2] == 2 && dp[7][1] == 1);
        for (int mask = 0; mask < 16; ++mask)
            if (!(mask & 1))
                for (int v = 0; v < 4; ++v) assert(dp[mask][v] == 0);  // masks without city 1 stay 0
    }
    // CSES 1690 sample: 2 routes.
    {
        vector<vector<int>> cnt(4, vector<int>(4, 0));
        int edges[][2] = {{1, 2}, {1, 3}, {2, 3}, {3, 2}, {2, 4}, {3, 4}};
        for (auto &e : edges) cnt[e[0] - 1][e[1] - 1]++;
        assert(hamiltonian_paths(cnt, 0)[15][3] == 2);
    }
    // n = 1: one route of length 0; assignment of one job; partition of one item.
    assert(hamiltonian_paths({{0}}, 0)[1][0] == 1);
    assert(min_tour({{0}}) == 0 && min_assignment({{7}}) == 7 && best_partition({0, 5})[1] == 5);
    // Big multiplicities: the product needs ll before % MOD.
    {
        vector<vector<int>> cnt(3, vector<int>(3, 400));
        assert(hamiltonian_paths(cnt, 0)[7][2] == brute_paths(cnt, 0, 2));
    }

    mt19937_64 rng(2024);
    for (int it = 0; it < 1500; ++it) {
        int n = 1 + rng() % 7;
        vector<vector<int>> cnt(n, vector<int>(n, 0));
        for (int u = 0; u < n; ++u)
            for (int v = 0; v < n; ++v)
                if (u != v && rng() % 3) cnt[u][v] = rng() % 3;
        int s = rng() % n;
        auto dp = hamiltonian_paths(cnt, s);
        for (int t = 0; t < n; ++t) assert(dp[(1 << n) - 1][t] == brute_paths(cnt, s, t));

        vector<vector<ll>> d(n, vector<ll>(n, INF));
        for (int u = 0; u < n; ++u)
            for (int v = 0; v < n; ++v)
                if (u != v && rng() % 4) d[u][v] = rng() % 50;
        assert(min_tour(d) == brute_tour(d));

        vector<vector<ll>> cost(n, vector<ll>(n));
        for (auto &r : cost)
            for (auto &x : r) x = rng() % 100;
        assert(min_assignment(cost) == brute_assign(cost));

        vector<ll> value(1 << n);
        for (auto &x : value) x = (ll)(rng() % 41) - 20;
        value[0] = 0;
        vector<int> groups;
        assert(best_partition(value)[(1 << n) - 1] == brute_part(value, n, 0, groups));
    }
    cout << "bitmask-subset-iterate: all tests passed\n";
    return 0;
}
