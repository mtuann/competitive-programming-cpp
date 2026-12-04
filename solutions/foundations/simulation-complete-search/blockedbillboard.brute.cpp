// Brute force for Blocked Billboard: paint the unit cells. Cell (x, y) is the square [x, x + 1) x [y, y + 1);
// a billboard with corners (x1, y1), (x2, y2) covers the cells x1 <= x < x2, y1 <= y < y2. Count the billboard
// cells the truck does not cover. Coordinates are in [-1000, 1000], so at most 2000 x 2000 cells.
#include <iostream>
#include <vector>

using namespace std;

int main() {
    const int OFF = 1000, W = 2000;
    vector<char> g(W * W, 0);
    int r[3][4];
    for (auto &q : r) cin >> q[0] >> q[1] >> q[2] >> q[3];
    for (int k = 0; k < 3; ++k)
        for (int x = r[k][0]; x < r[k][2]; ++x)
            for (int y = r[k][1]; y < r[k][3]; ++y) g[(x + OFF) * W + (y + OFF)] |= (k < 2 ? 1 : 2);
    long long visible = 0;
    for (char c : g) visible += (c == 1);  // a billboard cell, not under the truck
    cout << visible << '\n';
    return 0;
}
