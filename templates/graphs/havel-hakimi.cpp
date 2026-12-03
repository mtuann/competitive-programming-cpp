// Template: realise a degree sequence (Havel-Hakimi with a priority queue) and test it (Erdos-Gallai)
// Signal: "vertex i must have exactly d_i neighbours", "player i plays d_i games, each pair at most once",
//         "build a simple graph with these degrees, or say it is impossible".
// Assumes: vertices 1..n; d[0] unused and d[1..n] >= 0 read directly from a 1-based input. Simple graph: no loops,
//          no multiple edges.
// Exposes: bool havel_hakimi(d, edges): true and the edges (u, v) of one simple graph with deg(v) = d[v], or false
//          when no such graph exists. bool erdos_gallai(d): the same yes/no answer without building anything.
// Complexity: havel_hakimi O((n + m) log n) time, O(n + m) memory, m = (d_1 + ... + d_n) / 2 edges;
//             erdos_gallai O(n log n) time (one sort, then one linear pass), O(n) memory.
// Main trap: the vertex taken out must be joined to the d LARGEST remaining degrees, not to any d vertices
//            (and not to the next ones by index); an odd sum or a degree >= n is impossible.
// Demo input: n, then d_1 .. d_n. Demo output: IMPOSSIBLE, or the number of edges and the edges.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/degree-sequences/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/degree-sequences/chesstournament/

#include <algorithm>
#include <functional>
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

bool erdos_gallai(vector<int> d) {
    int n = static_cast<int>(d.size()) - 1;
    vector<long long> a(d.begin() + 1, d.end());
    sort(a.begin(), a.end(), greater<long long>());  // a[0] >= a[1] >= ... >= a[n-1]
    long long sum = 0;
    for (long long x : a) sum += x;
    if (sum % 2 != 0) return false;
    vector<long long> suf(n + 1, 0);  // suf[i] = a[i] + ... + a[n-1]
    for (int i = n - 1; i >= 0; --i) suf[i] = suf[i + 1] + a[i];
    long long left = 0;
    int p = n;  // a[p..n-1] are the values < k among the tail (p only moves left as k grows)
    for (int k = 1; k <= n; ++k) {
        left += a[k - 1];
        while (p > 0 && a[p - 1] < k) --p;
        int q = max(p, k);  // tail a[k..n-1]: indices k..q-1 have a[i] >= k, q..n-1 have a[i] < k
        long long right = 1LL * k * (k - 1) + 1LL * k * (q - k) + suf[q];
        if (left > right) return false;
    }
    return true;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<int> d(n + 1, 0);
    for (int v = 1; v <= n; ++v) cin >> d[v];
    vector<pair<int, int>> edges;
    if (!havel_hakimi(d, edges)) {
        cout << "IMPOSSIBLE\n";
        return 0;
    }
    cout << edges.size() << '\n';
    for (auto [u, v] : edges) cout << u << ' ' << v << '\n';
    return 0;
}
