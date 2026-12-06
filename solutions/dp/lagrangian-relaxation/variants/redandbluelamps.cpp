// Problem: Red and Blue Lamps, second route: exchange greedy with a heap ("regret" greedy)
// Judge: AtCoder ABC218 H
// Source URL: https://atcoder.jp/contests/abc218/tasks/abc218_h
// Topic: exactly k non-adjacent picks on a path, greedy with undo options
// Idea: the same reduction as the main file (R <= N / 2 after the color swap; reward = sum of B_i = A_{i-1} + A_i
//       over the red lamps, no two adjacent). Pick R times the largest available value v[i] in a heap; then replace
//       i and its two neighbors L, R in the linked list by ONE node of value v[L] + v[R] - v[i]: picking that
//       node later means "undo i, take L and R instead" (one more pick, the same non-adjacency). A neighbor that
//       is the end of the row cannot be taken, so then the new value is -INF. Each step is optimal because f(k)
//       is concave (the same fact the Aliens trick uses). O(N log N).

#include <iostream>
#include <queue>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    long long r;
    cin >> n >> r;
    r = min(r, n - r);

    vector<long long> a(n + 1, 0);  // a[0] = a[n] = 0
    for (int i = 1; i <= n - 1; ++i) cin >> a[i];

    const long long NEG_INF = -(1LL << 60);
    // nodes 1..n hold B_i; 0 and n + 1 are the ends of the row (never taken)
    vector<long long> v(n + 2, NEG_INF);
    vector<int> L(n + 2), R(n + 2);
    vector<char> dead(n + 2, 0);
    for (int i = 1; i <= n; ++i) v[i] = a[i - 1] + a[i];
    for (int i = 0; i <= n + 1; ++i) L[i] = i - 1, R[i] = i + 1;

    priority_queue<pair<long long, int>> pq;
    for (int i = 1; i <= n; ++i) pq.push({v[i], i});

    auto remove_node = [&](int x) {  // unlink x (never an end node)
        dead[x] = 1;
        R[L[x]] = R[x];
        L[R[x]] = L[x];
    };

    long long ans = 0;
    for (long long step = 0; step < r; ++step) {
        while (dead[pq.top().second] || pq.top().first != v[pq.top().second]) pq.pop();
        int i = pq.top().second;
        pq.pop();
        ans += v[i];
        int l = L[i], rr = R[i];
        bool ends = (l == 0 || rr == n + 1);
        long long merged = ends ? NEG_INF : v[l] + v[rr] - v[i];
        if (merged < NEG_INF) merged = NEG_INF;
        if (l != 0) remove_node(l);
        if (rr != n + 1) remove_node(rr);
        v[i] = merged;
        pq.push({v[i], i});
    }
    cout << ans << '\n';
    return 0;
}
