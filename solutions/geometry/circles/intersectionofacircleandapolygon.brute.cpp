// Brute force for Intersection of a Circle and a Polygon (AOJ CGL_7_H), by numerical integration over x:
// area = integral of the length of {y : (x, y) in the polygon, x^2 + y^2 <= r^2}. The substitution x = r sin t
// removes the square-root ends of the circle; between consecutive breakpoints (vertices, points where an edge
// meets the circle, x = -r and x = r) the integrand is smooth, and Simpson's rule with steps of at most 0.002 in t
// is accurate to far below 1e-5.
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <vector>
using namespace std;
using ld = long double;
struct P {
    ld x, y;
};

ld slice(const vector<P> &p, ld r, ld x) {
    ld s = sqrtl(max((ld)0, r * r - x * x));
    vector<ld> ys;
    int n = p.size();
    for (int i = 0; i < n; ++i) {
        P a = p[i], b = p[(i + 1) % n];
        if ((a.x < x) != (b.x < x)) ys.push_back(a.y + (b.y - a.y) * (x - a.x) / (b.x - a.x));
    }
    sort(ys.begin(), ys.end());
    ld len = 0;
    for (size_t i = 0; i + 1 < ys.size(); i += 2) len += max((ld)0, min(ys[i + 1], s) - max(ys[i], -s));
    return len;
}

int main() {
    int n;
    ld r;
    if (scanf("%d %Lf", &n, &r) != 2) return 0;
    vector<P> p(n);
    for (auto &q : p) scanf("%Lf %Lf", &q.x, &q.y);
    vector<ld> xs = {-r, r};
    for (int i = 0; i < n; ++i) {
        xs.push_back(p[i].x);
        P a = p[i], b = p[(i + 1) % n];
        ld dx = b.x - a.x, dy = b.y - a.y, A = dx * dx + dy * dy, B = a.x * dx + a.y * dy, C = a.x * a.x + a.y * a.y - r * r;
        ld D = B * B - A * C;
        if (A > 0 && D >= 0)
            for (ld t : {(-B - sqrtl(D)) / A, (-B + sqrtl(D)) / A})
                if (t >= 0 && t <= 1) xs.push_back(a.x + t * dx);
    }
    vector<ld> th;
    for (ld x : xs)
        if (x >= -r && x <= r) th.push_back(asinl(max((ld)-1, min((ld)1, x / r))));
    sort(th.begin(), th.end());
    ld total = 0;
    for (size_t i = 0; i + 1 < th.size(); ++i) {
        ld lo = th[i], hi = th[i + 1];
        if (hi - lo < 1e-15) continue;
        int M = 2 * max(8, (int)ceill((hi - lo) / 0.004L));  // Simpson intervals of width at most 0.002
        ld h = (hi - lo) / M, acc = 0;
        for (int j = 0; j <= M; ++j) {
            ld t = lo + j * h, w = (j == 0 || j == M) ? 1 : (j % 2 ? 4 : 2);
            t = min(hi - 1e-13L * (hi - lo), max(lo + 1e-13L * (hi - lo), t));
            acc += w * slice(p, r, r * sinl(t)) * r * cosl(t);
        }
        total += acc * h / 3;
    }
    printf("%.12Lf\n", total);
    return 0;
}
