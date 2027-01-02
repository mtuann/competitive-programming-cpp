// Brute force for UVa 12310: no half-edges and no sweep. Cut the plane at every vertex x into strips, join the gaps of neighboring
// strips where the vertical line between them is open (DSU), and compare the region of each query with the region of each label.
#include <algorithm>
#include <iostream>
#include <numeric>
#include <set>
#include <vector>
using namespace std;

using ld = long double;
struct S {
    ld x1, y1, x2, y2;
    ld at(ld x) const { return y1 + (y2 - y1) * (x - x1) / (x2 - x1); }
};

int main() {
    int n, m, p, q;
    while (cin >> n >> m >> p >> q && n) {
        vector<ld> x(n + 1), y(n + 1);
        set<ld> xs;
        for (int i = 1; i <= n; ++i) cin >> x[i] >> y[i], xs.insert(x[i]);
        vector<S> s(m);
        for (auto &e : s) {
            int u, v;
            cin >> u >> v;
            if (x[u] > x[v] || (x[u] == x[v] && y[u] > y[v])) swap(u, v);
            e = {x[u], y[u], x[v], y[v]};
        }
        vector<ld> X(xs.begin(), xs.end());
        X.insert(X.begin(), -1e7L), X.push_back(1e7L);
        int K = X.size() - 1, cells = 0;
        vector<vector<int>> ord(K);
        vector<int> base(K);
        for (int k = 0; k < K; ++k) {
            ld mid = (X[k] + X[k + 1]) / 2;
            for (int i = 0; i < m; ++i)
                if (s[i].x1 < mid && mid < s[i].x2) ord[k].push_back(i);
            sort(ord[k].begin(), ord[k].end(), [&](int a, int b) { return s[a].at(mid) < s[b].at(mid); });
            base[k] = cells, cells += ord[k].size() + 1;
        }
        auto cell = [&](int k, ld px, ld py) {
            int c = base[k];
            for (int i : ord[k]) c += s[i].at(px) < py;
            return c;
        };
        vector<int> dsu(cells);
        iota(dsu.begin(), dsu.end(), 0);
        auto find = [&](int v) {
            while (dsu[v] != v) v = dsu[v] = dsu[dsu[v]];
            return v;
        };
        for (int k = 1; k < K; ++k) {
            vector<ld> ys{-1e8L, 1e8L};
            for (auto &e : s)
                if (e.x1 <= X[k] && X[k] <= e.x2) {
                    if (e.x1 == e.x2) ys.push_back(e.y1), ys.push_back(e.y2);
                    else ys.push_back(e.at(X[k]));
                }
            sort(ys.begin(), ys.end());
            for (size_t t = 0; t + 1 < ys.size(); ++t) {
                if (ys[t + 1] - ys[t] < 1e-8L) continue;
                ld mid = (ys[t] + ys[t + 1]) / 2;
                bool wall = false;
                for (auto &e : s) wall |= e.x1 == X[k] && e.x2 == X[k] && e.y1 < mid && mid < e.y2;
                if (!wall) dsu[find(cell(k - 1, X[k], mid))] = find(cell(k, X[k], mid));
            }
        }
        auto region = [&] {
            ld px, py;
            cin >> px >> py;
            int k = upper_bound(X.begin(), X.end(), px) - X.begin() - 1;
            return find(cell(k, px, py));
        };
        vector<int> label(cells, 0);
        for (int i = 1; i <= p; ++i) label[region()] = i;
        while (q--) cout << label[region()] << '\n';
    }
}
