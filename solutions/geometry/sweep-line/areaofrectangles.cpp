// Problem: Area of Rectangles
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1741
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/geometry/sweep-line/areaofrectangles/
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/geometry/sweep-line/
// 1 <= n <= 1e5 rectangles, -1e6 <= x1 < x2 <= 1e6, -1e6 <= y1 < y2 <= 1e6; print the area of their union
// (up to 4e12: long long). Sweep over x, cover-count segment tree over the compressed y values.

#include <algorithm>
#include <cstdio>
#include <vector>

using namespace std;

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<long long> x1(n), y1(n), x2(n), y2(n), ys;
    for (int i = 0; i < n; ++i) {
        scanf("%lld %lld %lld %lld", &x1[i], &y1[i], &x2[i], &y2[i]);
        ys.push_back(y1[i]), ys.push_back(y2[i]);
    }
    sort(ys.begin(), ys.end());
    ys.erase(unique(ys.begin(), ys.end()), ys.end());
    int m = ys.size() - 1;
    vector<int> cnt(4 * m, 0);
    vector<long long> len(4 * m, 0);
    auto update = [&](auto &&self, int node, int l, int r, int ql, int qr, int v) -> void {
        if (qr <= l || r <= ql) return;
        if (ql <= l && r <= qr) {
            cnt[node] += v;
        } else {
            int mid = (l + r) / 2;
            self(self, 2 * node, l, mid, ql, qr, v);
            self(self, 2 * node + 1, mid, r, ql, qr, v);
        }
        if (cnt[node] > 0) len[node] = ys[r] - ys[l];
        else if (r - l == 1) len[node] = 0;
        else len[node] = len[2 * node] + len[2 * node + 1];
    };
    struct Event {
        long long x;
        int v, lo, hi;
    };
    vector<Event> ev;
    for (int i = 0; i < n; ++i) {
        int lo = lower_bound(ys.begin(), ys.end(), y1[i]) - ys.begin();
        int hi = lower_bound(ys.begin(), ys.end(), y2[i]) - ys.begin();
        ev.push_back({x1[i], +1, lo, hi});
        ev.push_back({x2[i], -1, lo, hi});
    }
    sort(ev.begin(), ev.end(), [](const Event &p, const Event &q) { return p.x < q.x; });
    long long area = 0;
    for (size_t i = 0; i < ev.size(); ++i) {
        if (i > 0) area += len[1] * (ev[i].x - ev[i - 1].x);
        update(update, 1, 0, m, ev[i].lo, ev[i].hi, ev[i].v);
    }
    printf("%lld\n", area);
    return 0;
}
