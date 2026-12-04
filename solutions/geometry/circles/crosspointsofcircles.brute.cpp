// Brute force for Cross Points of Circles (AOJ CGL_7_E), by a different route: subtract the two circle equations
// to get the radical line a x + b y = c (integers), then intersect it with circle 1 by solving a quadratic in the
// coordinate along which the line is steeper. The discriminant is computed exactly in __int128.
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <utility>
#include <vector>
using namespace std;
using ll = long long;
using i128 = __int128;
using ld = long double;

int main() {
    ll x1, y1, r1, x2, y2, r2;
    if (scanf("%lld %lld %lld %lld %lld %lld", &x1, &y1, &r1, &x2, &y2, &r2) != 6) return 0;
    // shift circle 1 to the origin: X^2 + Y^2 = r1^2 and (X - p)^2 + (Y - q)^2 = r2^2
    ll p = x2 - x1, q = y2 - y1;
    // subtract: 2 p X + 2 q Y = p^2 + q^2 + r1^2 - r2^2
    i128 a = 2 * (i128)p, b = 2 * (i128)q, c = (i128)p * p + (i128)q * q + (i128)r1 * r1 - (i128)r2 * r2;
    vector<pair<ld, ld>> pts;
    bool swapped = false;
    if (llabs(p) < llabs(q)) swap(a, b), swapped = true;  // now |a| >= |b|: solve for X = (c - b Y) / a
    // (c - b Y)^2 + a^2 Y^2 = a^2 r1^2  ->  (a^2 + b^2) Y^2 - 2 b c Y + c^2 - a^2 r1^2 = 0
    i128 A = a * a + b * b, B = b * c, C = c * c - a * a * (i128)r1 * r1;
    i128 D = B * B - A * C;                               // quarter discriminant, exact
    if (D < 0) return 0;
    ld sq = sqrtl((ld)D);
    for (int s : {-1, 1}) {
        ld Y = ((ld)B + s * sq) / (ld)A, X = ((ld)c - (ld)b * Y) / (ld)a;
        if (swapped) swap(X, Y);
        pts.push_back({X + x1, Y + y1});
    }
    sort(pts.begin(), pts.end());
    printf("%.10Lf %.10Lf %.10Lf %.10Lf\n", pts[0].first, pts[0].second, pts[1].first, pts[1].second);
    return 0;
}
