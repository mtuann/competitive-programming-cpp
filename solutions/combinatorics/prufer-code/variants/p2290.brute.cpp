// Brute force for Luogu P2290: try every set of n - 1 edges of the complete graph on 1..n (n <= 7, at most
// C(21, 6) = 54264 sets), keep the acyclic ones (n - 1 edges and no cycle = a tree) whose degrees are d.
// It never uses the Prüfer code.
#include <iostream>
#include <numeric>
#include <utility>
#include <vector>
using namespace std;

int n;
vector<int> d, deg, dsu;
vector<pair<int, int>> all;
long long cnt = 0;

int find(int x) { return dsu[x] == x ? x : find(dsu[x]); }

void rec(size_t from, int left, vector<pair<int, int>>& chosen) {
    if (left == 0) {
        iota(dsu.begin(), dsu.end(), 0);
        deg.assign(n + 1, 0);
        for (auto [a, b] : chosen) {
            if (find(a) == find(b)) return;
            dsu[find(a)] = find(b);
            ++deg[a], ++deg[b];
        }
        for (int v = 1; v <= n; ++v)
            if (deg[v] != d[v]) return;
        ++cnt;
        return;
    }
    for (size_t i = from; i < all.size(); ++i) {
        chosen.push_back(all[i]);
        rec(i + 1, left - 1, chosen);
        chosen.pop_back();
    }
}

int main() {
    cin >> n;
    d.assign(n + 1, 0);
    dsu.assign(n + 1, 0);
    for (int v = 1; v <= n; ++v) cin >> d[v];
    for (int a = 1; a <= n; ++a)
        for (int b = a + 1; b <= n; ++b) all.push_back({a, b});
    vector<pair<int, int>> chosen;
    rec(0, n - 1, chosen);  // n = 1: the empty edge set, degree 0
    cout << cnt << '\n';
    return 0;
}
