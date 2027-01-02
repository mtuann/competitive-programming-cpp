// Brute force for Luogu P4073: no half-edges and no sweep. Cut the plane at every vertex x into strips; the cells of a strip are
// the gaps between its segments. Cells touch through the vertical lines (weight 0), through a vertical segment or through a
// segment between two gaps of a strip (its weight). The cells of the outer face are found by a flood fill and deleted.
// Then, per query, a DFS over links of weight <= w for the smallest possible w. Meant for small inputs only.
#include <algorithm>
#include <iostream>
#include <numeric>
#include <set>
#include <vector>
using namespace std;

using ld = long double;
struct S {
    ld x1, y1, x2, y2;
    int h;
    ld at(ld x) const { return y1 + (y2 - y1) * (x - x1) / (x2 - x1); }
};

int main() {
    int n, m;
    cin >> n >> m;
    vector<ld> x(n + 1), y(n + 1);
    set<ld> xs;
    for (int i = 1; i <= n; ++i) cin >> x[i] >> y[i], xs.insert(x[i]);
    vector<S> s(m);
    for (auto &e : s) {
        int u, v;
        cin >> u >> v >> e.h;
        if (x[u] > x[v] || (x[u] == x[v] && y[u] > y[v])) swap(u, v);
        e.x1 = x[u], e.y1 = y[u], e.x2 = x[v], e.y2 = y[v];
    }
    vector<ld> X(xs.begin(), xs.end());
    X.insert(X.begin(), X[0] - 1e8L), X.push_back(X.back() + 1e8L);  // strips left and right of everything
    int K = X.size() - 1;
    vector<vector<int>> ord(K);
    vector<int> base(K);
    int cells = 0;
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
    vector<vector<pair<int, int>>> g(cells);
    auto link = [&](int a, int b, int w) { g[a].push_back({b, w}), g[b].push_back({a, w}); };
    for (int k = 0; k < K; ++k)
        for (size_t i = 0; i < ord[k].size(); ++i) link(base[k] + i, base[k] + i + 1, s[ord[k][i]].h);
    for (int k = 1; k < K; ++k) {
        vector<ld> ys{-1e9L, 1e9L};
        for (auto &e : s)
            if (e.x1 <= X[k] && X[k] <= e.x2) {
                if (e.x1 == e.x2) ys.push_back(e.y1), ys.push_back(e.y2);
                else ys.push_back(e.at(X[k]));
            }
        sort(ys.begin(), ys.end());
        for (size_t t = 0; t + 1 < ys.size(); ++t) {
            if (ys[t + 1] - ys[t] < 1e-7L) continue;
            ld mid = (ys[t] + ys[t + 1]) / 2;
            int w = 0;
            for (auto &e : s)
                if (e.x1 == X[k] && e.x2 == X[k] && e.y1 < mid && mid < e.y2) w = e.h;
            link(cell(k - 1, X[k], mid), cell(k, X[k], mid), w);
        }
    }
    vector<char> bad(cells, 0), seen;
    vector<int> st{0};
    bad[0] = 1;  // the leftmost strip is outside
    while (!st.empty()) {
        int v = st.back();
        st.pop_back();
        for (auto [u, w] : g[v])
            if (w == 0 && !bad[u]) bad[u] = 1, st.push_back(u);
    }
    vector<int> ws{0};
    for (auto &e : s) ws.push_back(e.h);
    sort(ws.begin(), ws.end());
    int q;
    cin >> q;
    while (q--) {
        int c[2];
        for (int &v : c) {
            ld px, py;
            cin >> px >> py;
            if (px < X[0] || px > X[K]) {
                v = 0;
                continue;
            }
            int k = upper_bound(X.begin(), X.end(), px) - X.begin() - 1;
            k = min(k, K - 1);
            // on a strip border the two sides are one region there: use the right strip at the border itself
            v = cell(k, px, py);
        }
        int ans = -1;
        if (!bad[c[0]] && !bad[c[1]])
            for (int w : ws) {
                seen.assign(cells, 0);
                seen[c[0]] = 1, st = {c[0]};
                while (!st.empty()) {
                    int v = st.back();
                    st.pop_back();
                    for (auto [u, z] : g[v])
                        if (z <= w && !bad[u] && !seen[u]) seen[u] = 1, st.push_back(u);
                }
                if (seen[c[1]]) {
                    ans = w;
                    break;
                }
            }
        cout << ans << '\n';
    }
    return 0;
}
