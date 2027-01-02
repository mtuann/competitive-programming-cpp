// Problem: 1019D - Large Triangle
// Judge: Codeforces
// Source URL: https://codeforces.com/problemset/problem/1019/D
// Topic: geometry, direction sweep (points kept in projection order over all O(n^2) directions)
// Idea: sort the points by (x, y) and the pairs by direction. When the sweep reaches the pair (i, j), its two points are
//       neighbors in the order and the order is sorted by the signed distance to the line ij, so a third point with
//       twice the area 2S is found by binary search, on the left (+2S) and on the right (-2S). Then swap i and j.
// Limits: 3 <= n <= 2000, |x|, |y| <= 1e9, 1 <= S <= 2e18, no three points collinear; 3 s, 256 MB.
//         O(n^2 log n) time, 16 MB for the 1999000 pairs. Every cross product is at most 8e18 in absolute value.

#include <algorithm>
#include <cstdio>
#include <numeric>
#include <utility>
#include <vector>

using namespace std;

using ll = long long;

struct Pt {
    ll x, y;
};
Pt operator-(const Pt &a, const Pt &b) { return {a.x - b.x, a.y - b.y}; }
ll cross(const Pt &u, const Pt &v) { return u.x * v.y - u.y * v.x; }

int main() {
    int n;
    ll s;
    if (scanf("%d %lld", &n, &s) != 2) return 0;
    vector<Pt> p(n);
    for (auto &q : p) scanf("%lld %lld", &q.x, &q.y);
    const ll need = 2 * s;  // at most 4e18: fits long long

    sort(p.begin(), p.end(), [](const Pt &a, const Pt &b) { return a.x != b.x ? a.x < b.x : a.y < b.y; });
    vector<pair<int, int>> ev;
    ev.reserve((size_t)n * (n - 1) / 2);
    for (int i = 0; i < n; ++i)
        for (int j = i + 1; j < n; ++j) ev.push_back({i, j});
    sort(ev.begin(), ev.end(), [&](const pair<int, int> &e, const pair<int, int> &f) {
        ll c = cross(p[e.second] - p[e.first], p[f.second] - p[f.first]);
        return c != 0 ? c > 0 : e < f;
    });

    vector<int> ord(n), pos(n);
    iota(ord.begin(), ord.end(), 0);
    iota(pos.begin(), pos.end(), 0);
    for (auto [i, j] : ev) {
        Pt a = p[i], d = p[j] - p[i];
        for (ll want : {need, -need}) {
            auto it = partition_point(ord.begin(), ord.end(), [&](int q) { return cross(d, p[q] - a) < want; });
            if (it != ord.end() && cross(d, p[*it] - a) == want) {
                puts("Yes");
                for (int q : {i, j, *it}) printf("%lld %lld\n", p[q].x, p[q].y);
                return 0;
            }
        }
        swap(ord[pos[i]], ord[pos[j]]);
        swap(pos[i], pos[j]);
    }
    puts("No");
    return 0;
}
