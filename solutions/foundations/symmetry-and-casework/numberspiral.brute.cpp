// Brute force for CSES 1071 Number Spiral, without the reflection and without the two cases:
// count the cells of the layers before z (layer k has 2k - 1 cells), then walk the cells of layer z one by one in the
// order of the statement's picture until (y, x) is reached. O(z) per query: fine for z up to about 1e6.
//   even layer z: down column z from row 1 to row z, then left along row z from column z - 1 to 1
//   odd layer z:  right along row z from column 1 to z, then up column z from row z - 1 to 1
#include <algorithm>
#include <iostream>

using namespace std;

int main() {
    int t;
    cin >> t;
    while (t--) {
        long long y, x;
        cin >> y >> x;
        long long z = max(y, x), before = 0;
        for (long long k = 1; k < z; ++k) before += 2 * k - 1;
        long long step = 0, cy, cx, dy, dx, turnAfter;
        if (z % 2 == 0) {
            cy = 1, cx = z, dy = 1, dx = 0;  // start at the top of column z, go down
        } else {
            cy = z, cx = 1, dy = 0, dx = 1;  // start at the left end of row z, go right
        }
        turnAfter = z - 1;  // after z - 1 moves the walk reaches the corner (z, z) and turns
        while (!(cy == y && cx == x)) {
            if (step == turnAfter) {
                if (z % 2 == 0) dy = 0, dx = -1;  // then left
                else dy = -1, dx = 0;            // then up
            }
            cy += dy, cx += dx, ++step;
        }
        cout << before + step + 1 << '\n';
    }
    return 0;
}
