// Problem: P4357 [CQOI2016] K 远点对 (K-th Farthest Pair)
// Judge: Luogu
// Source URL: https://www.luogu.com.cn/problem/P4357
// Topic: geometry, convex hull and rotating calipers, repeated K times
// Idea: find the farthest pair of the current points (hull + calipers), take one of its ends, offer its distances to all
// other points to a min-heap of size K, and delete it. Every round finds a new pair at least as far as every pair that
// remains, so after K rounds the heap holds the K largest distances; stop earlier when its top is >= the diameter.
// The points are sorted once and stay sorted, so a hull is O(N) and a round O(N log K) with the heap.
// Limits: N <= 1e5, K <= 100, 0 <= X, Y < 2^31: a squared distance is at most 2 (2^31 - 1)^2 < 2^63, and so is a cross
// product of two differences. 3 s. Time O(N log N + K N log K) for every input.

#include <algorithm>
#include <cstdio>
#include <functional>
#include <queue>
#include <utility>
#include <vector>

using namespace std;

using ll = long long;

struct Point {
    ll x, y;
    bool operator<(const Point& o) const { return x != o.x ? x < o.x : y < o.y; }
};

ll dist2(const Point& a, const Point& b) { return (a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y); }
ll cross(const Point& a, const Point& b, const Point& c, const Point& d) {  // (b - a) x (d - c)
    return (b.x - a.x) * (d.y - c.y) - (b.y - a.y) * (d.x - c.x);
}

// p is sorted: {squared diameter, position of one of its ends}.
pair<ll, int> diameter(const vector<Point>& p) {
    int n = p.size(), m = 0;
    static vector<int> h;
    h.assign(2 * n + 1, 0);
    for (int i = 0; i < n; ++i) {                          // lower chain
        while (m >= 2 && cross(p[h[m - 2]], p[h[m - 1]], p[h[m - 2]], p[i]) <= 0) --m;
        h[m++] = i;
    }
    for (int i = n - 2, base = m + 1; i >= 0; --i) {       // upper chain
        while (m >= base && cross(p[h[m - 2]], p[h[m - 1]], p[h[m - 2]], p[i]) <= 0) --m;
        h[m++] = i;
    }
    m = max(1, m - 1);                                     // the first corner was added twice
    pair<ll, int> best = {0, h[0]};
    for (int i = 0, j = m > 1; i < m; ++i) {
        const Point &a = p[h[i]], &b = p[h[(i + 1) % m]];
        for (int step = 0; step < m && cross(a, b, p[h[j]], p[h[(j + 1) % m]]) > 0; ++step) j = (j + 1) % m;
        for (int k : {j, (j + 1) % m}) best = max(best, max(make_pair(dist2(a, p[h[k]]), h[i]), make_pair(dist2(b, p[h[k]]), h[k])));
    }
    return best;
}

int main() {
    int n, k;
    if (scanf("%d %d", &n, &k) != 2) return 0;
    vector<Point> p(n);
    for (auto& q : p)
        if (scanf("%lld %lld", &q.x, &q.y) != 2) return 0;
    sort(p.begin(), p.end());
    priority_queue<ll, vector<ll>, greater<ll>> heap;      // the K largest squared distances so far
    while (p.size() > 1) {
        auto [d, e] = diameter(p);
        if ((int)heap.size() == k && heap.top() >= d) break;
        Point q = p[e];
        p.erase(p.begin() + e);
        for (auto& r : p) {
            ll v = dist2(q, r);
            if ((int)heap.size() < k) heap.push(v);
            else if (v > heap.top()) heap.pop(), heap.push(v);
        }
    }
    printf("%lld\n", heap.top());
    return 0;
}
