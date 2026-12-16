// Brute force for AGC002 D Stamp Rally: for each query try t = 1, 2, ... and BFS from x and y over the
// edges 1..t; the first t whose union of reached vertices has at least z vertices is the answer.
// O(Q * M * (N + M)); small tests only.
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<int> ea(m + 1), eb(m + 1);
    for (int i = 1; i <= m; ++i) cin >> ea[i] >> eb[i];
    int q;
    cin >> q;
    while (q--) {
        int x, y, z;
        cin >> x >> y >> z;
        for (int t = 1; t <= m; ++t) {
            vector<vector<int>> g(n + 1);
            for (int i = 1; i <= t; ++i) g[ea[i]].push_back(eb[i]), g[eb[i]].push_back(ea[i]);
            vector<int> seen(n + 1, 0), st = {x, y};
            seen[x] = seen[y] = 1;
            int c = 2;
            while (!st.empty()) {
                int u = st.back();
                st.pop_back();
                for (int v : g[u])
                    if (!seen[v]) seen[v] = 1, ++c, st.push_back(v);
            }
            if (c >= z) {
                cout << t << '\n';
                break;
            }
        }
    }
    return 0;
}
