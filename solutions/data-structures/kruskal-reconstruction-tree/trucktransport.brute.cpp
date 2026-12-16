// Brute force for Luogu P1967 Truck Transport: for each truck, try every limit value z from the largest
// down and BFS over the roads with limit >= z; the first z that connects x and y is the answer.
// O(q * m * (n + m)); small tests only.
#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<int> rx(m), ry(m), rz(m);
    for (int i = 0; i < m; ++i) cin >> rx[i] >> ry[i] >> rz[i];
    vector<int> zs = rz;
    sort(zs.rbegin(), zs.rend());
    int q;
    cin >> q;
    while (q--) {
        int x, y;
        cin >> x >> y;
        int ans = -1;
        for (int z : zs) {
            vector<vector<int>> g(n + 1);
            for (int i = 0; i < m; ++i)
                if (rz[i] >= z) g[rx[i]].push_back(ry[i]), g[ry[i]].push_back(rx[i]);
            vector<int> seen(n + 1, 0), st = {x};
            seen[x] = 1;
            while (!st.empty()) {
                int u = st.back();
                st.pop_back();
                for (int v : g[u])
                    if (!seen[v]) seen[v] = 1, st.push_back(v);
            }
            if (seen[y]) { ans = z; break; }
        }
        cout << ans << '\n';
    }
    return 0;
}
