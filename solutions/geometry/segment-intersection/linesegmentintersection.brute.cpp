// Brute force for CSES 2190 Line Segment Intersection: solve the line equations exactly.
// A point of segment ab is a + t(b - a) with 0 <= t <= 1. If the directions are not parallel, solve
// a + t r = c + u s by Cramer's rule and check 0 <= t, u <= 1 with integer fractions (no rounding).
// If they are parallel (or a segment is a point), the segments meet only if they lie on one line, and then
// the common part is an interval whose ends are among a, b, c, d: test each endpoint against the other
// segment with the dot product (0 <= (p - a).r <= r.r). No orientation signs, no bounding boxes.
#include <iostream>

using namespace std;
using i128 = __int128_t;

struct P { long long x, y; };

i128 cr(i128 ax, i128 ay, i128 bx, i128 by) { return ax * by - ay * bx; }

// 0 <= num / den <= 1 for den != 0
bool unit(i128 num, i128 den) {
    if (den < 0) num = -num, den = -den;
    return 0 <= num && num <= den;
}

// p lies on segment a + t(b - a), t in [0, 1]
bool contains(P a, P b, P p) {
    i128 rx = b.x - a.x, ry = b.y - a.y, px = p.x - a.x, py = p.y - a.y;
    if (rx == 0 && ry == 0) return px == 0 && py == 0;
    if (cr(rx, ry, px, py) != 0) return false;
    i128 dot = rx * px + ry * py;
    return 0 <= dot && dot <= rx * rx + ry * ry;
}

bool meet(P a, P b, P c, P d) {
    i128 rx = b.x - a.x, ry = b.y - a.y, sx = d.x - c.x, sy = d.y - c.y;
    i128 qx = c.x - a.x, qy = c.y - a.y;
    i128 den = cr(rx, ry, sx, sy);
    if (den != 0) return unit(cr(qx, qy, sx, sy), den) && unit(cr(qx, qy, rx, ry), den);
    return contains(a, b, c) || contains(a, b, d) || contains(c, d, a) || contains(c, d, b);
}

int main() {
    int t;
    cin >> t;
    while (t--) {
        P a, b, c, d;
        cin >> a.x >> a.y >> b.x >> b.y >> c.x >> c.y >> d.x >> d.y;
        cout << (meet(a, b, c, d) ? "YES" : "NO") << '\n';
    }
    return 0;
}
