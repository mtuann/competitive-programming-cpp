// Brute force for VNOJ VMWTREE (Lai la cay khung): list the path u -> v explicitly (climb both
// ends to their common ancestor with parent and depth arrays), then take the min / max of the
// weights on it, or write the weights back in reverse order. O(V) per query: small inputs only.
#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, q;
    cin >> n >> q;
    vector<long long> w(n + 1);
    for (int i = 1; i <= n; ++i) cin >> w[i];
    vector<vector<int>> g(n + 1);
    for (int i = 0; i < n - 1; ++i) {
        int u, v;
        cin >> u >> v;
        g[u].push_back(v);
        g[v].push_back(u);
    }
    vector<int> par(n + 1, 0), dep(n + 1, 0), order = {1};
    vector<bool> seen(n + 1, false);
    seen[1] = true;
    for (size_t i = 0; i < order.size(); ++i)
        for (int v : g[order[i]])
            if (!seen[v]) seen[v] = true, par[v] = order[i], dep[v] = dep[order[i]] + 1, order.push_back(v);
    while (q--) {
        int type, u, v;
        cin >> type >> u >> v;
        vector<int> front, back;  // path = front (from u up) + reversed back (down to v)
        while (u != v) {
            if (dep[u] >= dep[v]) front.push_back(u), u = par[u];
            else back.push_back(v), v = par[v];
        }
        front.push_back(u);
        front.insert(front.end(), back.rbegin(), back.rend());
        vector<long long> vals;
        for (int x : front) vals.push_back(w[x]);
        if (type == 1) cout << *min_element(vals.begin(), vals.end()) << '\n';
        else if (type == 2) cout << *max_element(vals.begin(), vals.end()) << '\n';
        else {
            reverse(vals.begin(), vals.end());
            for (size_t i = 0; i < front.size(); ++i) w[front[i]] = vals[i];
        }
    }
    return 0;
}
