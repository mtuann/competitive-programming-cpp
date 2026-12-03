// Brute force for CSES 2192 Point in Polygon, independent of ray casting: a query is on the boundary when it is
// collinear with some edge and between its ends ((a - q) . (b - q) <= 0); otherwise it is inside when the winding
// number, the sum of the signed angles a - q -> b - q over all edges divided by 2 pi, is not 0.
// The cross and dot products are exact in long double (64-bit mantissa) for |x|, |y| <= 1e9.
#include <cmath>
#include <iostream>
#include <vector>
using namespace std;
typedef long long ll;

int main() {
    int n, m;
    cin >> n >> m;
    vector<ll> x(n), y(n);
    for (int i = 0; i < n; ++i) cin >> x[i] >> y[i];
    while (m--) {
        ll px, py;
        cin >> px >> py;
        bool on = false;
        long double ang = 0;
        for (int i = 0; i < n; ++i) {
            int j = (i + 1) % n;
            long double ax = x[i] - px, ay = y[i] - py, bx = x[j] - px, by = y[j] - py;
            long double cr = ax * by - ay * bx, dt = ax * bx + ay * by;
            if (cr == 0 && dt <= 0) on = true;
            ang += atan2l(cr, dt);
        }
        if (on) cout << "BOUNDARY\n";
        else if (llroundl(ang / (2 * acosl(-1.0L))) != 0) cout << "INSIDE\n";
        else cout << "OUTSIDE\n";
    }
    return 0;
}
