// Problem: Intersection Points
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1740
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/geometry/sweep-line/intersectionpoints/
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/geometry/sweep-line/
// 1 <= n <= 1e5 horizontal or vertical segments, |coordinates| <= 1e6, x1 <= x2, y1 <= y2; no parallel segments
// intersect and no endpoint is an intersection point. Count the intersection points (up to 2.5e9: long long).

#include <algorithm>
#include <cstdio>
#include <vector>

using namespace std;

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    const int OFF = 1000001;           // y + OFF is a Fenwick index in 1..2000001
    const int M = 2 * OFF;
    vector<int> bit(M + 1, 0);
    auto add = [&](int i, int v) { for (; i <= M; i += i & -i) bit[i] += v; };
    auto pre = [&](int i) { long long s = 0; for (; i > 0; i -= i & -i) s += bit[i]; return s; };

    struct Event {
        int x, type, a, b;  // type 0 insert, 1 query, 2 remove
    };
    vector<Event> ev;
    for (int i = 0; i < n; ++i) {
        int x1, y1, x2, y2;
        scanf("%d %d %d %d", &x1, &y1, &x2, &y2);
        if (y1 == y2) {
            ev.push_back({x1, 0, y1, y1});
            ev.push_back({x2, 2, y1, y1});
        } else {
            ev.push_back({x1, 1, y1, y2});
        }
    }
    sort(ev.begin(), ev.end(), [](const Event &p, const Event &q) { return p.x != q.x ? p.x < q.x : p.type < q.type; });
    long long count = 0;
    for (const Event &e : ev) {
        if (e.type == 0) add(e.a + OFF, +1);
        else if (e.type == 2) add(e.a + OFF, -1);
        else count += pre(e.b + OFF) - pre(e.a + OFF - 1);
    }
    printf("%lld\n", count);
    return 0;
}
