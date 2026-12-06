// Brute force for CSES 1700 Tree Isomorphism I: try every bijection p of the vertices
// with p[1] = 1 (the roots must match) and accept when p maps every edge of the first tree onto an edge of the second.
// O(n! * n) per test: fine for n <= 8.
#include <algorithm>
#include <iostream>
#include <numeric>
#include <vector>
using namespace std;

int main() {
    int t;
    cin >> t;
    while (t--) {
        int n;
        cin >> n;
        vector<pair<int, int>> ea(n - 1);
        vector<vector<char>> isb(n + 1, vector<char>(n + 1, 0));
        for (auto& [u, v] : ea) cin >> u >> v;
        for (int i = 0; i < n - 1; ++i) {
            int u, v;
            cin >> u >> v;
            isb[u][v] = isb[v][u] = 1;
        }
        vector<int> p(n + 1);
        iota(p.begin(), p.end(), 0);
        bool found = false;
        do {
            if (p[1] != 1) continue;
            bool ok = true;
            for (auto [u, v] : ea) ok = ok && isb[p[u]][p[v]];
            found = found || ok;
        } while (!found && next_permutation(p.begin() + 1, p.end()));
        cout << (found ? "YES" : "NO") << '\n';
    }
    return 0;
}
