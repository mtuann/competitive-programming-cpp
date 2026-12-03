// Brute force for CSES 2191 Polygon Area, independent of the shoelace sum when the polygon is small:
// Pick's theorem 2A = 2I + B - 2, with every lattice point of the bounding box classified one by one
// (boundary: collinear and between the ends; inside: angle-sum winding number != 0).
// For a bounding box wider than 60 (the 1e9 edge and max cases) it falls back to the trapezoid formula
// 2A = |sum (x[j] - x[i]) * (y[i] + y[j])| in __int128, a different formula from the solution's cross sum.
#include <cmath>
#include <iostream>
#include <string>
#include <vector>
using namespace std;
typedef long long ll;
typedef __int128 i128;

string str(i128 v) {
    if (v == 0) return "0";
    string s;
    bool neg = v < 0;
    if (neg) v = -v;
    while (v > 0) s = char('0' + (int)(v % 10)) + s, v /= 10;
    return neg ? "-" + s : s;
}

int main() {
    int n;
    cin >> n;
    vector<ll> x(n), y(n);
    for (int i = 0; i < n; ++i) cin >> x[i] >> y[i];
    ll lx = x[0], hx = x[0], ly = y[0], hy = y[0];
    for (int i = 0; i < n; ++i) lx = min(lx, x[i]), hx = max(hx, x[i]), ly = min(ly, y[i]), hy = max(hy, y[i]);
    if (hx - lx > 60 || hy - ly > 60) {
        i128 s = 0;
        for (int i = 0; i < n; ++i) {
            int j = (i + 1) % n;
            s += (i128)(x[j] - x[i]) * (y[i] + y[j]);
        }
        cout << str(s < 0 ? -s : s) << '\n';
        return 0;
    }
    ll I = 0, B = 0;
    for (ll px = lx; px <= hx; ++px)
        for (ll py = ly; py <= hy; ++py) {
            bool on = false;
            long double ang = 0;
            for (int i = 0; i < n; ++i) {
                int j = (i + 1) % n;
                ll ax = x[i] - px, ay = y[i] - py, bx = x[j] - px, by = y[j] - py;
                ll cr = ax * by - ay * bx, dt = ax * bx + ay * by;
                if (cr == 0 && dt <= 0) on = true;
                ang += atan2l((long double)cr, (long double)dt);
            }
            if (on) ++B;
            else if (llroundl(ang / (2 * acosl(-1.0L))) != 0) ++I;
        }
    cout << 2 * I + B - 2 << '\n';
    return 0;
}
