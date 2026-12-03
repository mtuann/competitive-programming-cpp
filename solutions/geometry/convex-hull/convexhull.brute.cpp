// Brute force for CSES 2195 Convex Hull, O(n^3): point p is on the boundary of the hull iff some
// other point q has every point r on the closed left side of the directed line p -> q
// (cross(q - p, r - p) >= 0); that line is then a supporting line through p.
// Prints the boundary points sorted by (x, y); the checker compares sets.
#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<pair<long long, long long>> p(n);
    for (auto &[x, y] : p) cin >> x >> y;
    vector<pair<long long, long long>> out;
    for (int i = 0; i < n; ++i) {
        bool on = false;
        for (int j = 0; j < n && !on; ++j) {
            if (j == i) continue;
            bool ok = true;
            for (int k = 0; k < n && ok; ++k) {
                __int128 c = (__int128)(p[j].first - p[i].first) * (p[k].second - p[i].second) -
                             (__int128)(p[j].second - p[i].second) * (p[k].first - p[i].first);
                if (c < 0) ok = false;
            }
            on = ok;
        }
        if (on) out.push_back(p[i]);
    }
    sort(out.begin(), out.end());
    cout << out.size() << '\n';
    for (auto [x, y] : out) cout << x << ' ' << y << '\n';
}
