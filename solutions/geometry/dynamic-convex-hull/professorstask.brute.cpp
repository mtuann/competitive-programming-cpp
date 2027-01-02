// Brute force for Codeforces 70D: keep all points; q is outside the hull exactly when some input point a has every
// input point on the left side of the ray q -> a (or on that ray), so a line through q has the whole set on one side.
// O(n^2) per query, no hull, no order.
#include <cstdio>
#include <utility>
#include <vector>
using namespace std;

using P = pair<long long, long long>;

bool inside(const vector<P>& p, P q) {
    for (auto& a : p)
        if (a == q) return true;
    for (auto& a : p) {
        bool all_left = true;
        for (auto& b : p) {
            long long ux = a.first - q.first, uy = a.second - q.second, vx = b.first - q.first, vy = b.second - q.second;
            long long c = ux * vy - uy * vx, d = ux * vx + uy * vy;
            if (c < 0 || (c == 0 && d < 0)) all_left = false;
        }
        if (all_left) return false;
    }
    return true;
}

int main() {
    int q;
    if (scanf("%d", &q) != 1) return 0;
    vector<P> p;
    while (q--) {
        int t;
        long long x, y;
        scanf("%d %lld %lld", &t, &x, &y);
        if (t == 1) p.push_back({x, y});
        else puts(inside(p, {x, y}) ? "YES" : "NO");
    }
    return 0;
}
