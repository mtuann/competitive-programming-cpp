// Problem: Rectangle Sum
// Judge: Library Checker
// Source URL: https://judge.yosupo.jp/problem/rectangle_sum
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/2d-range-queries/rectanglesum/
// Template: templates/data-structures/offline-rectangle-sum.cpp (unchanged).
// Convention: the judge's half-open rectangle l <= x < r, d <= y < u becomes the template's inclusive
//   [l, r - 1] x [d, u - 1] once, right after reading; y values are compressed to ranks 1..k.

#include <algorithm>
#include <iostream>
#include <string>
#include <vector>

using namespace std;

struct Point { long long x, y, w; };
struct Rect { long long x1, y1, x2, y2; };

vector<long long> rectangle_sums(vector<Point> pts, const vector<Rect> &rects) {
    vector<long long> ys;  // compressed y: rank of value v is lower_bound(v) + 1, in 1..k
    for (const auto &p : pts) ys.push_back(p.y);
    sort(ys.begin(), ys.end());
    ys.erase(unique(ys.begin(), ys.end()), ys.end());
    int k = ys.size();
    vector<long long> bit(k + 1, 0);  // 1-based Fenwick tree over ranks
    auto add = [&](int i, long long w) { for (; i <= k; i += i & -i) bit[i] += w; };
    auto prefix = [&](int i) { long long s = 0; for (; i > 0; i -= i & -i) s += bit[i]; return s; };

    struct Event { long long x; int id, sign; };  // answer[id] += sign * (weight of points with x' <= x in [y1, y2])
    vector<Event> ev;
    for (int id = 0; id < (int)rects.size(); ++id) {
        ev.push_back({rects[id].x2, id, +1});
        ev.push_back({rects[id].x1 - 1, id, -1});
    }
    sort(ev.begin(), ev.end(), [](const Event &a, const Event &b) { return a.x < b.x; });
    sort(pts.begin(), pts.end(), [](const Point &a, const Point &b) { return a.x < b.x; });

    vector<long long> ans(rects.size(), 0);
    size_t p = 0;
    for (const auto &e : ev) {
        while (p < pts.size() && pts[p].x <= e.x) {  // every point with x <= e.x is in the tree
            add(lower_bound(ys.begin(), ys.end(), pts[p].y) - ys.begin() + 1, pts[p].w);
            ++p;
        }
        const Rect &r = rects[e.id];
        int lo = lower_bound(ys.begin(), ys.end(), r.y1) - ys.begin();      // ranks lo + 1 .. hi have y in [y1, y2]
        int hi = upper_bound(ys.begin(), ys.end(), r.y2) - ys.begin();
        ans[e.id] += e.sign * (prefix(hi) - prefix(lo));
    }
    return ans;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, q;
    cin >> n >> q;
    vector<Point> pts(n);
    for (auto &p : pts) cin >> p.x >> p.y >> p.w;
    vector<Rect> rects(q);
    for (auto &r : rects) {
        long long l, d, rr, u;
        cin >> l >> d >> rr >> u;
        r = {l, d, rr - 1, u - 1};  // half-open -> inclusive, the only conversion
    }
    string out;
    for (long long s : rectangle_sums(pts, rects)) out += to_string(s) + '\n';
    cout << out;
    return 0;
}
