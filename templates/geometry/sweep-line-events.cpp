// Template: sweep line over sorted events (horizontal x vertical segment intersections; union area of rectangles)
// Signal: objects that start and stop along one axis; the answer only changes at their endpoints ("events").
// Assumes: integer coordinates with |c| <= 1e9. Segments are closed and axis-parallel, given with x1 <= x2 and
//          y1 <= y2; y1 == y2 is horizontal, x1 == x2 vertical, no segment is a single point. Touching counts
//          (an endpoint on another segment is an intersection); only horizontal x vertical pairs are counted.
//          Rectangles have x1 < x2, y1 < y2. The Fenwick tree is 1-based over the sorted distinct y values;
//          the cover tree is over elementary y-intervals [ys[i], ys[i + 1]), 0-based, half-open.
// Exposes: Seg, count_hv_intersections(segs), Rect, union_area(rects).
// Complexity: O(n log n) time, O(n) memory for both.
// Main trap: the order of events with equal x is the boundary policy: insert, then query, then remove = closed.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/geometry/sweep-line/

#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

struct Seg {
    long long x1, y1, x2, y2;
};

long long count_hv_intersections(const vector<Seg> &segs) {
    vector<long long> ys;
    for (const Seg &s : segs)
        if (s.y1 == s.y2) ys.push_back(s.y1);
    sort(ys.begin(), ys.end());
    ys.erase(unique(ys.begin(), ys.end()), ys.end());
    int m = ys.size();
    vector<int> bit(m + 1, 0);  // Fenwick: how many active horizontals at each y, 1-based
    auto add = [&](int i, int v) { for (; i <= m; i += i & -i) bit[i] += v; };
    auto pre = [&](int i) { long long s = 0; for (; i > 0; i -= i & -i) s += bit[i]; return s; };
    auto rank = [&](long long y) { return int(lower_bound(ys.begin(), ys.end(), y) - ys.begin()); };  // # of ys < y

    struct Event {
        long long x;
        int type;  // 0 insert a horizontal, 1 query a vertical, 2 remove a horizontal
        long long a, b;
    };
    vector<Event> ev;
    for (const Seg &s : segs) {
        if (s.y1 == s.y2) {
            ev.push_back({s.x1, 0, s.y1, s.y1});
            ev.push_back({s.x2, 2, s.y1, s.y1});
        } else {
            ev.push_back({s.x1, 1, s.y1, s.y2});
        }
    }
    sort(ev.begin(), ev.end(), [](const Event &p, const Event &q) { return p.x != q.x ? p.x < q.x : p.type < q.type; });
    long long count = 0;
    for (const Event &e : ev) {
        if (e.type == 0) add(rank(e.a) + 1, +1);
        else if (e.type == 2) add(rank(e.a) + 1, -1);
        else count += pre(rank(e.b + 1)) - pre(rank(e.a));  // active horizontals with a <= y <= b
    }
    return count;
}

struct Rect {
    long long x1, y1, x2, y2;
};

long long union_area(const vector<Rect> &rects) {
    vector<long long> ys;
    for (const Rect &r : rects) ys.push_back(r.y1), ys.push_back(r.y2);
    sort(ys.begin(), ys.end());
    ys.erase(unique(ys.begin(), ys.end()), ys.end());
    int m = ys.size() - 1;  // elementary intervals [ys[i], ys[i + 1]), i = 0..m-1
    vector<int> cnt(4 * m, 0);         // how many rectangles cover the whole node interval (never pushed down)
    vector<long long> len(4 * m, 0);   // covered length inside the node interval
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
        int v, lo, hi;  // +1 open / -1 close the y-range [ys[lo], ys[hi])
    };
    vector<Event> ev;
    for (const Rect &r : rects) {
        int lo = lower_bound(ys.begin(), ys.end(), r.y1) - ys.begin();
        int hi = lower_bound(ys.begin(), ys.end(), r.y2) - ys.begin();
        ev.push_back({r.x1, +1, lo, hi});
        ev.push_back({r.x2, -1, lo, hi});
    }
    sort(ev.begin(), ev.end(), [](const Event &p, const Event &q) { return p.x < q.x; });
    long long area = 0;
    for (size_t i = 0; i < ev.size(); ++i) {
        if (i > 0) area += len[1] * (ev[i].x - ev[i - 1].x);  // the slab between two events
        update(update, 1, 0, m, ev[i].lo, ev[i].hi, ev[i].v);
    }
    return area;
}

int main() {
    // CSES 1740 sample: 2 intersections; CSES 1741 sample: area 24
    cout << count_hv_intersections({{2, 3, 7, 3}, {3, 1, 3, 5}, {6, 2, 6, 6}}) << ' '
         << union_area({{1, 3, 4, 5}, {3, 1, 7, 4}, {5, 3, 8, 6}}) << '\n';
    return 0;
}
