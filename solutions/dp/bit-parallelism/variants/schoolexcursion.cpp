// Problem: School Excursion
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1706/
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/dp/bit-parallelism/schoolexcursion/
// Idea (no bitset): DSU components, cnt[s] = number of components of size s, then the bounded-knapsack
// reachability DP over the distinct sizes: for size s, used[x] = fewest copies of s needed to reach x in this round;
// x becomes reachable from x - s when x - s is reachable with fewer than cnt[s] copies. The sizes sum to n, so there
// are at most 446 distinct sizes for n = 1e5: O(n * distinct sizes) = at most 4.5e7 steps, O(n) memory.

#include <iostream>
#include <numeric>
#include <string>
#include <vector>

using namespace std;

vector<int> parent_, sz;
int find(int v) {
    while (parent_[v] != v) v = parent_[v] = parent_[parent_[v]];
    return v;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    cin >> n >> m;
    parent_.resize(n + 1), sz.assign(n + 1, 1);
    iota(parent_.begin(), parent_.end(), 0);
    for (int i = 0; i < m; ++i) {
        int a, b;
        cin >> a >> b;
        a = find(a), b = find(b);
        if (a == b) continue;
        if (sz[a] < sz[b]) swap(a, b);
        parent_[b] = a, sz[a] += sz[b];
    }
    vector<int> cnt(n + 1, 0);
    for (int v = 1; v <= n; ++v)
        if (find(v) == v) cnt[sz[v]]++;  // only roots: one entry per component

    vector<char> can(n + 1, 0);  // can[x]: some set of components has exactly x children
    vector<int> used(n + 1, 0);
    can[0] = 1;
    for (int s = 1; s <= n; ++s) {
        if (!cnt[s]) continue;
        for (int x = 0; x <= n; ++x) {
            if (can[x]) used[x] = 0;  // reachable before this size: no copy needed
            else if (x >= s && can[x - s] && used[x - s] < cnt[s]) can[x] = 1, used[x] = used[x - s] + 1;
        }
    }
    string out(n, '0');
    for (int k = 1; k <= n; ++k) out[k - 1] = can[k] ? '1' : '0';
    cout << out << '\n';
    return 0;
}
