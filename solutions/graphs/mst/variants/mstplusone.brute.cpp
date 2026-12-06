// Brute force for ABC 235 E: for every query, run Kruskal on G plus the query edge (all weights distinct, so the MST
// is unique) and report whether the query edge was taken. O(Q * M log M): small inputs only.
#include <algorithm>
#include <iostream>
#include <numeric>
#include <vector>
using namespace std;

int main() {
    int n, m, q;
    cin >> n >> m >> q;
    vector<int> a(m + 1), b(m + 1);
    vector<long long> c(m + 1);
    for (int i = 0; i < m; ++i) cin >> a[i] >> b[i] >> c[i];
    while (q--) {
        cin >> a[m] >> b[m] >> c[m];  // the query edge is index m
        vector<int> order(m + 1);
        iota(order.begin(), order.end(), 0);
        sort(order.begin(), order.end(), [&](int x, int y) { return c[x] < c[y]; });
        vector<int> p(n + 1);
        iota(p.begin(), p.end(), 0);
        auto find = [&](int x) {
            while (p[x] != x) x = p[x];
            return x;
        };
        bool used = false;
        for (int i : order) {
            int x = find(a[i]), y = find(b[i]);
            if (x == y) continue;
            p[x] = y;
            if (i == m) used = true;
        }
        cout << (used ? "Yes" : "No") << '\n';
    }
    return 0;
}
