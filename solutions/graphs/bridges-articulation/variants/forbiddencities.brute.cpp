// Brute force for CSES 1705 Forbidden Cities: for every query, a BFS from a that never enters c.
// O(q (n + m)): only for the small and edge tests.
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, m, q;
    cin >> n >> m >> q;
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < m; ++i) {
        int a, b;
        cin >> a >> b;
        adj[a].push_back(b), adj[b].push_back(a);
    }
    while (q--) {
        int a, b, c;
        cin >> a >> b >> c;
        bool ok = false;
        if (a != c && b != c) {
            vector<char> seen(n + 1, 0);
            vector<int> st{a};
            seen[a] = 1;
            while (!st.empty()) {
                int v = st.back();
                st.pop_back();
                for (int w : adj[v])
                    if (w != c && !seen[w]) seen[w] = 1, st.push_back(w);
            }
            ok = seen[b];
        }
        cout << (ok ? "YES" : "NO") << '\n';
    }
}
