// Brute force for Codeforces 1402B: try every pair of cities; add the road when it joins two different components and touches
// every segment (old or new) only at common ends. It always succeeds: the drawing can be completed to a triangulation.
#include <iostream>
#include <numeric>
#include <utility>
#include <vector>
using namespace std;

using ll = long long;
using P = pair<ll, ll>;
ll cross(P a, P b, P c) { return (b.first - a.first) * (c.second - a.second) - (b.second - a.second) * (c.first - a.first); }
int sgn(ll v) { return (v > 0) - (v < 0); }
bool inside(P a, P b, P q) { return cross(a, b, q) == 0 && min(a, b) < q && q < max(a, b); }

int main() {
    int n;
    cin >> n;
    vector<P> p(2 * n);
    for (auto &q : p) cin >> q.first >> q.second;
    vector<pair<int, int>> e;
    vector<int> c(2 * n);
    iota(c.begin(), c.end(), 0);
    for (int i = 0; i < n; ++i) e.push_back({2 * i, 2 * i + 1}), c[2 * i + 1] = 2 * i;
    for (int i = 0; i < 2 * n; ++i)
        for (int j = i + 1; j < 2 * n; ++j) {
            if (c[i] == c[j]) continue;
            bool ok = true;
            for (auto &w : p) ok = ok && !inside(p[i], p[j], w);
            for (auto [a, b] : e)
                ok = ok && !(sgn(cross(p[i], p[j], p[a])) * sgn(cross(p[i], p[j], p[b])) < 0 && sgn(cross(p[a], p[b], p[i])) * sgn(cross(p[a], p[b], p[j])) < 0);
            if (!ok) continue;
            e.push_back({i, j});
            int from = c[i], to = c[j];
            for (int &v : c)
                if (v == from) v = to;
            cout << p[i].first << ' ' << p[i].second << ' ' << p[j].first << ' ' << p[j].second << '\n';
        }
    return 0;
}
