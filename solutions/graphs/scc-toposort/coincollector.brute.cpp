// Brute force for CSES 1686 Coin Collector: simulate every walk. A state is (current room, set of rooms already
// visited); from (v, S) a tunnel v -> w leads to (w, S + {w}). Search all states reachable from every start
// (v, {v}) and take the largest coin sum of a visited set. O(2^n * (n + m)); fine for n <= 12.
#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<long long> k(n);
    for (auto &x : k) cin >> x;
    vector<vector<int>> adj(n);
    for (int i = 0; i < m; ++i) {
        int a, b;
        cin >> a >> b;
        adj[a - 1].push_back(b - 1);
    }
    vector<vector<char>> seen(n, vector<char>(1 << n, 0));
    vector<pair<int, int>> st;
    for (int s = 0; s < n; ++s) seen[s][1 << s] = 1, st.push_back({s, 1 << s});
    long long best = 0;
    while (!st.empty()) {
        auto [v, mask] = st.back();
        st.pop_back();
        long long sum = 0;
        for (int i = 0; i < n; ++i)
            if (mask >> i & 1) sum += k[i];
        best = max(best, sum);
        for (int w : adj[v]) {
            int nm = mask | 1 << w;
            if (!seen[w][nm]) seen[w][nm] = 1, st.push_back({w, nm});
        }
    }
    cout << best << '\n';
    return 0;
}
