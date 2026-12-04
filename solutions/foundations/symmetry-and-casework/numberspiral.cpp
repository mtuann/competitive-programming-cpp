// CSES 1071 Number Spiral: the number in row y, column x of the infinite spiral.
// Symmetry: an odd layer is an even layer reflected in the main diagonal, so swap (y, x) on odd layers.
// Casework: in an even layer z, a cell is either on column z (corner included) or on row z left of the corner.
// Rows and columns are 1-based, as in the statement. O(1) per query; answers up to 1e18 need long long.
#include <algorithm>
#include <iostream>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int t;
    cin >> t;
    while (t--) {
        long long y, x;
        cin >> y >> x;
        long long z = max(y, x);  // the layer: cells (z-1)^2 + 1 .. z^2
        if (z % 2 == 1) swap(y, x);  // odd layer: reflect, now it runs like an even one

        long long ans;
        if (x == z) {
            ans = (z - 1) * (z - 1) + y;  // case 1: down column z, corner included
        } else {
            ans = z * z - x + 1;  // case 2: row z, left of the corner (y == z, x < z)
        }
        cout << ans << '\n';
    }
    return 0;
}
