// Brute force for Library Checker Counting C4's: try every set of 4 input edges (O(m^4), small m only). Four edges
// form a C4 when they touch exactly 4 vertices, every vertex twice, and join 4 different pairs (two parallel pairs
// would also give every vertex degree 2). Each such set adds 1 to the answer of each of its 4 edges.
#include <algorithm>
#include <iostream>
#include <map>
#include <set>
#include <utility>
#include <vector>

using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<pair<int, int>> e(m);
    for (auto& [u, v] : e) cin >> u >> v;
    vector<long long> ans(m, 0);
    for (int a = 0; a < m; ++a)
        for (int b = a + 1; b < m; ++b)
            for (int c = b + 1; c < m; ++c)
                for (int d = c + 1; d < m; ++d) {
                    int ids[4] = {a, b, c, d};
                    map<int, int> deg;
                    set<pair<int, int>> pairs;
                    for (int id : ids) {
                        auto [u, v] = e[id];
                        ++deg[u], ++deg[v];
                        pairs.insert({min(u, v), max(u, v)});
                    }
                    bool ok = deg.size() == 4 && pairs.size() == 4;
                    for (auto [vtx, dg] : deg) ok = ok && dg == 2;
                    if (ok)
                        for (int id : ids) ++ans[id];
                }
    for (int i = 0; i < m; ++i) cout << ans[i] << (i + 1 < m ? ' ' : '\n');
}
