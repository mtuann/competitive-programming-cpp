// Brute force for POJ 2398: two toys are in the same bin when no partition separates them (exact fractions, O(n m^2)).
#include <iostream>
#include <map>
#include <vector>
using namespace std;
using ll = long long;

int main() {
    int n, m;
    while (cin >> n && n) {
        ll x1, y1, x2, y2;
        cin >> m >> x1 >> y1 >> x2 >> y2;
        vector<ll> u(n), l(n), x(m), y(m);
        for (int i = 0; i < n; ++i) cin >> u[i] >> l[i];
        for (int j = 0; j < m; ++j) cin >> x[j] >> y[j];
        auto right = [&](int i, int j) { return l[i] * (y1 - y2) + (u[i] - l[i]) * (y[j] - y2) < x[j] * (y1 - y2); };
        vector<char> used(m);
        map<int, int> bins;
        for (int a = 0; a < m; ++a) {
            if (used[a]) continue;
            int size = 0;
            for (int b = a; b < m; ++b) {
                bool same = !used[b];
                for (int i = 0; i < n && same; ++i) same = right(i, a) == right(i, b);
                if (same) used[b] = 1, ++size;
            }
            ++bins[size];
        }
        cout << "Box\n";
        for (auto [t, k] : bins) cout << t << ": " << k << '\n';
    }
}
