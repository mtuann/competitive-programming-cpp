// Brute force for CSES 1691 Mail Delivery: backtracking over the unused streets from crossroad 1,
// trying every street at every step, until all m are used and the walk is back at 1. Exponential;
// only for m <= 10. Prints one route or IMPOSSIBLE.
#include <iostream>
#include <utility>
#include <vector>
using namespace std;

int n, m;
vector<pair<int, int>> e;
vector<char> used;
vector<int> route;

bool go(int v, int left) {
    if (left == 0) return v == 1;
    for (int i = 0; i < m; ++i) {
        if (used[i] || (e[i].first != v && e[i].second != v)) continue;
        int to = e[i].first == v ? e[i].second : e[i].first;
        used[i] = 1, route.push_back(to);
        if (go(to, left - 1)) return true;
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
