// Problem: Chess Tournament
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1697
// Topic: degree sequences (Havel-Hakimi with a priority queue)
// Idea: players are vertices 1..n, games are edges of a simple graph (each pair at most once), and player i must
// have degree x_i. Repeatedly take the player with the most games left and pair them with the players that have
// the most games left; if there are not enough such players, no schedule exists.
// Complexity: O((n + m) log n) with m = (x_1 + ... + x_n) / 2 <= 10^5 games.

#include <iostream>
#include <queue>
#include <utility>
#include <vector>

using namespace std;

bool havel_hakimi(const vector<int>& d, vector<pair<int, int>>& edges) {
    int n = static_cast<int>(d.size()) - 1;  // vertices 1..n
    edges.clear();
    long long sum = 0;
    for (int v = 1; v <= n; ++v) sum += d[v];
    if (sum % 2 != 0) return false;
    priority_queue<pair<int, int>> pq;  // (remaining degree, vertex), largest first
    for (int v = 1; v <= n; ++v)
        if (d[v] > 0) pq.push({d[v], v});
    vector<pair<int, int>> taken;
    while (!pq.empty()) {
        auto [k, v] = pq.top();  // the largest remaining degree
        pq.pop();
        taken.clear();
        for (int i = 0; i < k; ++i) {  // join v to the k largest other remaining degrees
            if (pq.empty()) return false;  // fewer than k vertices still need an edge
            taken.push_back(pq.top());
            pq.pop();
        }
        for (auto [ku, u] : taken) {
            edges.push_back({v, u});
            if (ku > 1) pq.push({ku - 1, u});
        }
    }
    return true;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<int> x(n + 1, 0);
    for (int i = 1; i <= n; ++i) cin >> x[i];
    vector<pair<int, int>> games;
    if (!havel_hakimi(x, games)) {
        cout << "IMPOSSIBLE\n";
        return 0;
    }
    cout << games.size() << '\n';
    for (auto [a, b] : games) cout << a << ' ' << b << '\n';
    return 0;
}
