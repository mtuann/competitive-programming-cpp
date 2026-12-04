// Brute force for Codeforces 240E Road Repairs: try every subset of the roads that need repairing, smallest first,
// and BFS from city 1 over the good roads plus the subset. Exponential in the number of bad roads: small and edge
// tests only (at most about 16 bad roads).
#include <iostream>
#include <vector>

using namespace std;

int main() {
    int n, m;
    if (!(cin >> n >> m)) return 0;
    vector<int> a(m), b(m), c(m), bad;
    for (int i = 0; i < m; ++i) {
        cin >> a[i] >> b[i] >> c[i];
        if (c[i]) bad.push_back(i);
    }
    int k = (int)bad.size(), bestMask = -1;
    for (int mask = 0; mask < (1 << k); ++mask) {
        if (bestMask >= 0 && __builtin_popcount(mask) >= __builtin_popcount(bestMask)) continue;
        vector<vector<int>> adj(n + 1);
        for (int i = 0; i < m; ++i)
            if (!c[i]) adj[a[i]].push_back(b[i]);
        for (int j = 0; j < k; ++j)
            if (mask >> j & 1) adj[a[bad[j]]].push_back(b[bad[j]]);
        vector<int> seen(n + 1, 0), q{1};
        seen[1] = 1;
        for (size_t h = 0; h < q.size(); ++h)
            for (int y : adj[q[h]])
                if (!seen[y]) seen[y] = 1, q.push_back(y);
        if ((int)q.size() == n) bestMask = mask;
    }
    if (bestMask < 0) { cout << -1 << '\n'; return 0; }
    cout << __builtin_popcount(bestMask) << '\n';
    vector<int> ids;
    for (int j = 0; j < k; ++j)
        if (bestMask >> j & 1) ids.push_back(bad[j] + 1);
    for (size_t i = 0; i < ids.size(); ++i) cout << ids[i] << (i + 1 == ids.size() ? '\n' : ' ');
    return 0;
}
