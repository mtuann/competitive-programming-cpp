// Brute force for Luogu P18531, O(n^4): every plane through three points that has all points on one side is the plane of a facet.
// Collect these planes as (primitive outward normal, offset), each one once. The facet is a 2D problem: drop a coordinate whose
// normal component is not 0 and take the monotone chain of the points in the plane. With double area A2 of the projection,
// A2 / |w_k| is the same number for every dropped coordinate k; times |w| it is twice the area, times the offset it is the
// facet's part of six times the volume (exact). No incremental update, no triangles in space.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdio>
#include <set>
#include <utility>
#include <vector>

using namespace std;

using L = __int128;
using V = array<L, 3>;
L gcd(L a, L b) {
    if (a < 0) a = -a;
    if (b < 0) b = -b;
    while (b) swap(a %= b, b);
    return a;
}
V sub(V a, V b) { return {a[0] - b[0], a[1] - b[1], a[2] - b[2]}; }
V cross(V a, V b) { return {a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]}; }
L dot(V a, V b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<V> p(n);
    for (auto& q : p) {
        long long x, y, z;
        if (scanf("%lld %lld %lld", &x, &y, &z) != 3) return 0;
        q = {x, y, z};
    }
    sort(p.begin(), p.end()), p.erase(unique(p.begin(), p.end()), p.end()), n = p.size();
    set<pair<V, L>> planes;
    for (int a = 0; a < n; ++a)
        for (int b = a + 1; b < n; ++b)
            for (int c = b + 1; c < n; ++c) {
                V w = cross(sub(p[b], p[a]), sub(p[c], p[a]));
                L g = gcd(gcd(w[0], w[1]), w[2]);
                if (g == 0) continue;
                for (auto& x : w) x /= g;
                L h = dot(w, p[a]);
                bool pos = false, neg = false;
                for (auto& q : p) pos |= dot(w, q) > h, neg |= dot(w, q) < h;
                if (pos && neg) continue;
                if (pos) w = {-w[0], -w[1], -w[2]}, h = -h;
                planes.insert({w, h});
            }
    L vol6 = 0;
    long double area = 0;
    for (auto& [w, h] : planes) {
        int k = w[2] != 0 ? 2 : w[1] != 0 ? 1 : 0, i = (k + 1) % 3, j = (k + 2) % 3;
        vector<pair<L, L>> s, c;
        for (auto& q : p)
            if (dot(w, q) == h) s.push_back({q[i], q[j]});
        sort(s.begin(), s.end());
        for (int half = 0; half < 2; ++half) {             // lower chain, then upper chain
            size_t base = c.size();
            for (auto& q : s) {
                while (c.size() >= base + 2) {
                    auto [ax, ay] = c[c.size() - 2];
                    auto [bx, by] = c.back();
                    if ((bx - ax) * (q.second - ay) - (by - ay) * (q.first - ax) > 0) break;
                    c.pop_back();
                }
                c.push_back(q);
            }
            c.pop_back();
            reverse(s.begin(), s.end());
        }
        L a2 = 0;
        for (size_t t = 0; t < c.size(); ++t) {
            auto [ax, ay] = c[t];
            auto [bx, by] = c[(t + 1) % c.size()];
            a2 += ax * by - ay * bx;
        }
        a2 /= w[k] < 0 ? -w[k] : w[k];                     // exact: the facet's normal vector is an integer multiple of w
        long double X = w[0], Y = w[1], Z = w[2];
        area += a2 * sqrtl(X * X + Y * Y + Z * Z) / 2;
        vol6 += a2 * h;
    }
    printf("%.15Lf %.15Lf\n", area, (long double)vol6 / 6);
    return 0;
}
