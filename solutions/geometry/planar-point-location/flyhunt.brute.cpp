// Brute force for Timus 1848: every fly against every polygon with the crossing rule, border first.
#include <iostream>
#include <utility>
#include <vector>
using namespace std;
using ll = long long;
using P = pair<ll, ll>;
ll cross(P a, P b, P c) { return (b.first - a.first) * (c.second - a.second) - (b.second - a.second) * (c.first - a.first); }

int main() {
    int n, m;
    cin >> n;
    vector<P> f(n);
    for (auto &[x, y] : f) cin >> x >> y;
    cin >> m;
    while (m--) {
        int k, c = 0;
        cin >> k;
        vector<P> v(k);
        for (auto &[x, y] : v) cin >> x >> y;
        for (auto &q : f) {
            bool in = false, on = false;
            for (int i = 0; i < k; ++i) {
                P a = v[i], b = v[(i + 1) % k];
                if (cross(a, b, q) == 0 && min(a, b) <= q && q <= max(a, b)) on = true;
                if ((a.second > q.second) != (b.second > q.second) && (cross(a, b, q) > 0) == (b.second > a.second)) in = !in;
            }
            c += in || on;
        }
        cout << c << '\n';
    }
}
