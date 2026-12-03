// Brute force for Codeforces 87E Mogohu-Rea Idol: a hill h works iff 3h lies in A + B + C. The
// Minkowski sum of convex polygons is the convex hull of all n1 * n2 * n3 vertex sums; build it with
// Andrew's monotone chain and test 3h against every edge (on the border counts as inside).
#include <algorithm>
#include <cstdio>
#include <vector>
using namespace std;
typedef long long ll;
typedef __int128 i128;
struct P { ll x, y; };
bool operator<(const P &a, const P &b) { return a.x != b.x ? a.x < b.x : a.y < b.y; }
i128 cross(P o, P a, P b) { return (i128)(a.x - o.x) * (b.y - o.y) - (i128)(a.y - o.y) * (b.x - o.x); }

int main() {
    vector<P> poly[3];
    for (auto &pl : poly) {
        int n;
        scanf("%d", &n);
        pl.resize(n);
        for (auto &p : pl) scanf("%lld %lld", &p.x, &p.y);
    }
    vector<P> pts;
    for (P a : poly[0])
        for (P b : poly[1])
            for (P c : poly[2]) pts.push_back({a.x + b.x + c.x, a.y + b.y + c.y});
    sort(pts.begin(), pts.end());
    pts.erase(unique(pts.begin(), pts.end(), [](P a, P b) { return a.x == b.x && a.y == b.y; }), pts.end());
    vector<P> h(2 * pts.size());
    int k = 0;
    for (size_t i = 0; i < pts.size(); ++i) {
        while (k >= 2 && cross(h[k - 2], h[k - 1], pts[i]) <= 0) --k;
        h[k++] = pts[i];
    }
    for (int i = (int)pts.size() - 2, t = k + 1; i >= 0; --i) {
        while (k >= t && cross(h[k - 2], h[k - 1], pts[i]) <= 0) --k;
        h[k++] = pts[i];
    }
    h.resize(k - 1);  // counterclockwise, at least 3 vertices (the cities are proper polygons)
    int m;
    scanf("%d", &m);
    while (m--) {
        P q;
        scanf("%lld %lld", &q.x, &q.y);
        q.x *= 3, q.y *= 3;
        bool in = true;
        for (size_t i = 0; i < h.size(); ++i)
            if (cross(h[i], h[(i + 1) % h.size()], q) < 0) in = false;
        puts(in ? "YES" : "NO");
    }
    return 0;
}
