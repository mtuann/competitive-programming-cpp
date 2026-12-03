// Brute force for CSES 1693 Teleporters Path: backtracking over the unused teleporters from level 1 until all
// m are used and the walk stands on level n. Exponential; only for m <= 10. Prints one route or IMPOSSIBLE.
#include <iostream>
#include <utility>
#include <vector>
using namespace std;

int n, m;
vector<pair<int, int>> e;
vector<char> used;
vector<int> route;

bool go(int v, int left) {
    if (left == 0) return v == n;
    for (int i = 0; i < m; ++i) {
        if (used[i] || e[i].first != v) continue;
        used[i] = 1, route.push_back(e[i].second);
        if (go(e[i].second, left - 1)) return true;
        used[i] = 0, route.pop_back();
    }
    return false;
}

int main() {
    cin >> n >> m;
    e.resize(m), used.assign(m, 0);
    for (auto &[a, b] : e) cin >> a >> b;
    route = {1};
    if (!go(1, m)) {
        cout << "IMPOSSIBLE\n";
        return 0;
    }
    for (int i = 0; i <= m; ++i) cout << route[i] << (i == m ? '\n' : ' ');
    return 0;
}
