// Problem: 1284E - New Year and Castle Construction
// Judge: Codeforces
// Source URL: https://codeforces.com/problemset/problem/1284/E
// Topic: geometry, direction sweep (how many points lie on each side of every line through two points)
// Idea: a 4-point set encloses p exactly when it does not fit in an open half-plane bounded by a line through p. A set
//       that fits has exactly one point q with the other three to the left of p -> q, so the sets that miss p number
//       sum over q of C(left(p, q), 3). When the sweep reaches a pair at positions k, k + 1, exactly k points are right
//       of the line and n - 2 - k are left of it: these are left(q, p) and left(p, q). O(1) per pair.
// Limits: 5 <= n <= 2500, |x|, |y| <= 1e9, no three points collinear; 3 s, 1024 MB.
//         O(n^2 log n) time, 25 MB for the 3123750 pairs. The answer is at most n * C(n - 1, 4) < 4.1e15.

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

ll choose3(ll m) { return m * (m - 1) * (m - 2) / 6; }

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<Pt> p(n);
    for (auto &q : p) scanf("%lld %lld", &q.x, &q.y);

    sort(p.begin(), p.end(), [](const Pt &a, const Pt &b) { return a.x != b.x ? a.x < b.x : a.y < b.y; });
    vector<pair<int, int>> ev;
    ev.reserve((size_t)n * (n - 1) / 2);
    for (int i = 0; i < n; ++i)
        for (int j = i + 1; j < n; ++j) ev.push_back({i, j});
    sort(ev.begin(), ev.end(), [&](const pair<int, int> &e, const pair<int, int> &f) {
        ll c = cross(p[e.second] - p[e.first], p[f.second] - p[f.first]);
        return c != 0 ? c > 0 : e < f;
    });

    vector<int> pos(n);  // the order itself is not needed: the position of a pair is the count
    iota(pos.begin(), pos.end(), 0);
    ll ans = n * (choose3(n - 1) * (n - 4) / 4);  // n * C(n - 1, 4)
    for (auto [i, j] : ev) {
        int k = pos[i];  // pos[j] == k + 1
        ans -= choose3(k) + choose3(n - 2 - k);
        pos[i] = k + 1, pos[j] = k;
    }
    printf("%lld\n", ans);
    return 0;
}
