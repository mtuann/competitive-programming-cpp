// Brute force for CSES 2189 Point Location Test: the 3x3 determinant | x y 1 | of p1, p2, p3, expanded on the
// absolute coordinates (six products, a different formula from the solution's two products of differences),
// in __int128. Positive = counter-clockwise = LEFT.
#include <iostream>
using namespace std;

int main() {
    int t;
    cin >> t;
    while (t--) {
        long long x1, y1, x2, y2, x3, y3;
        cin >> x1 >> y1 >> x2 >> y2 >> x3 >> y3;
        __int128 d = (__int128)x1 * y2 - (__int128)x2 * y1 + (__int128)x2 * y3 - (__int128)x3 * y2 +
                     (__int128)x3 * y1 - (__int128)x1 * y3;
        cout << (d > 0 ? "LEFT" : d < 0 ? "RIGHT" : "TOUCH") << '\n';
    }
}
