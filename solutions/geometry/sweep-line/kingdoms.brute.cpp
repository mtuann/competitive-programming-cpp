// Brute force for VNOJ KINGDOMS: for every house test every kingdom directly. A house is strictly
// inside a convex polygon when it lies strictly on the same side of every edge (exact 128-bit cross
// products, either orientation). Kingdoms are nested, so the house belongs to the containing kingdom
// with the smallest area. Prints 0 if no kingdom contains the house. O(Q * total vertices).
#include <iostream>
#include <vector>
using namespace std;
typedef long long ll;
typedef __int128 i128;

int main() {
    int n, q;
    cin >> n >> q;
    vector<vector<pair<ll, ll>>> poly(n);
    vector<i128> area2(n, 0);
    for (int i = 0; i < n; ++i) {
        int k;
        cin >> k;
        poly[i].resize(k);
        for (auto &p : poly[i]) cin >> p.first >> p.second;
        for (int j = 0; j < k; ++j) {
            auto a = poly[i][j], b = poly[i][(j + 1) % k];
            area2[i] += (i128)a.first * b.second - (i128)b.first * a.second;
        }
        if (area2[i] < 0) area2[i] = -area2[i];
    }
    while (q--) {
        ll x, y;
        cin >> x >> y;
        int best = -1;
        for (int i = 0; i < n; ++i) {
            int k = poly[i].size(), pos = 0, neg = 0;
            for (int j = 0; j < k; ++j) {
                auto a = poly[i][j], b = poly[i][(j + 1) % k];
                i128 c = (i128)(b.first - a.first) * (y - a.second) - (i128)(b.second - a.second) * (x - a.first);
                if (c > 0) ++pos;
                if (c < 0) ++neg;
            }
            bool inside = pos == k || neg == k;
            if (inside && (best == -1 || area2[i] < area2[best])) best = i;
        }
        cout << best + 1 << '\n';
    }
    return 0;
}
