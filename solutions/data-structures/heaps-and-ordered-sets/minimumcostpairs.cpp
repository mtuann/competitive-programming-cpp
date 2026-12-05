// Problem: Minimum Cost Pairs
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/3402
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/heaps-and-ordered-sets/minimumcostpairs/
// n numbers; a pair (a, b) costs |a - b|; for every k = 1..floor(n/2) print the minimum total cost of k disjoint pairs.
// Limits: 2 <= n <= 2e5, 1 <= x_i <= 1e9.
// Sort: some optimal k pairs are k neighbors in sorted order (uncross and shrink pairs), so the answer is the minimum sum
// of k pairwise non-adjacent gaps d_i = x_{i+1} - x_i. Greedy with regret on the gaps (smallest first, as in the template):
// take the smallest gap, replace it and its two neighbors by one node "left + right - taken".
// Complexity: O(n log n) time, O(n) memory.
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/heaps-and-ordered-sets/#greedy-with-regret-k-non-adjacent-items
#include <algorithm>
#include <climits>
#include <iostream>
#include <queue>
#include <utility>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<long long> x(n);
    for (auto &v : x) cin >> v;
    sort(x.begin(), x.end());

    int m = n - 1;                                     // gaps are nodes 1..m; 0 and m + 1 are sentinels
    const long long INF = LLONG_MAX / 4;               // "cannot be taken"
    vector<long long> val(m + 2, INF);
    vector<int> L(m + 2), R(m + 2);
    vector<char> dead(m + 2, 0);
    priority_queue<pair<long long, int>, vector<pair<long long, int>>, greater<>> pq;   // smallest on top
    for (int i = 0; i <= m + 1; ++i) L[i] = i - 1, R[i] = i + 1;
    for (int i = 1; i <= m; ++i) val[i] = x[i] - x[i - 1], pq.push({val[i], i});

    long long total = 0;
    for (int k = 1; k <= n / 2; ++k) {
        while (dead[pq.top().second] || pq.top().first != val[pq.top().second]) pq.pop();
        auto [v, g] = pq.top();
        pq.pop();
        total += v;                                    // pair the two numbers around gap g
        cout << total << (k < n / 2 ? ' ' : '\n');
        int l = L[g], r = R[g];
        val[g] = (val[l] == INF || val[r] == INF) ? INF : val[l] + val[r] - v;   // regret: undo g, take l and r
        if (l >= 1) dead[l] = 1, L[g] = L[l], R[L[g]] = g;
        if (r <= m) dead[r] = 1, R[g] = R[r], L[R[g]] = g;
        if (val[g] != INF) pq.push({val[g], g});
    }
    return 0;
}
