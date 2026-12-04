// Problem: Oil (ICPC World Finals 2016, problem G)
// Judge: Kattis
// Source URL: https://open.kattis.com/problems/oil2
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/geometry/sweep-line/oil/
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/geometry/sweep-line/
// 1 <= n <= 2000 horizontal deposits (x0, y)-(x1, y), |x0|, |x1| <= 1e6, 1 <= y <= 1e6, no two deposits share a
// point. One straight line collects the width |x1 - x0| of every deposit it touches (endpoints count). Print the
// largest total (up to 2000 * 2e6 = 4e9: long long).
// Method: some optimal line passes through the left endpoint of a deposit it hits, so try every left endpoint P
// as the pivot and sweep the line's direction around P. Every other deposit hit by a line through P is a closed
// interval of directions; directions are folded into the upper half-plane (a line through P has two opposite
// directions), sorted exactly by cross products, and at equal directions additions run before removals.
// O(n^2 log n) time, O(n) memory.

#include <algorithm>
#include <cstdio>
#include <vector>

using namespace std;

struct Dir {
    long long x, y;  // y > 0 after folding: a direction in the open upper half-plane
};
long long cross(const Dir &u, const Dir &v) { return u.x * v.y - u.y * v.x; }

struct Event {
    Dir d;
    long long w;  // +width when the deposit starts being hit, -width when it stops
};

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<long long> lo(n), hi(n), y(n);
    for (int i = 0; i < n; ++i) {
        scanf("%lld %lld %lld", &lo[i], &hi[i], &y[i]);
        if (lo[i] > hi[i]) swap(lo[i], hi[i]);
    }
    long long best = 0;
    vector<Event> ev;
    ev.reserve(2 * n);
    for (int p = 0; p < n; ++p) {
        const long long px = lo[p], py = y[p];  // pivot: the left endpoint of deposit p
        ev.clear();
        for (int j = 0; j < n; ++j) {
            if (y[j] == py) continue;  // a non-horizontal line through P meets y = py only at P
            Dir a{lo[j] - px, y[j] - py}, b{hi[j] - px, y[j] - py};
            if (a.y < 0) a = {-a.x, -a.y}, b = {-b.x, -b.y};  // fold: the opposite direction is the same line
            if (cross(a, b) < 0) swap(a, b);                    // a comes first in counter-clockwise order
            long long w = hi[j] - lo[j];
            ev.push_back({a, w});
            ev.push_back({b, -w});
        }
        sort(ev.begin(), ev.end(), [](const Event &e, const Event &f) {
            long long c = cross(e.d, f.d);
            if (c != 0) return c > 0;  // e's direction is clockwise of f's: e first
            return e.w > f.w;          // same direction: additions (w >= 0) before removals (closed intervals)
        });
        long long cur = hi[p] - lo[p], here = cur;  // the pivot's own deposit is always hit
        for (const Event &e : ev) {
            cur += e.w;
            here = max(here, cur);
        }
        best = max(best, here);
    }
    printf("%lld\n", best);
    return 0;
}
