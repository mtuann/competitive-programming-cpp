// Brute force for CSES 1072 Two Knights, and the table-maker of the page: it counts by the definition.
// For every cell, try the 8 knight moves and count the other cells NOT attacked from it; every
// unordered pair of cells is seen twice (once from each end), so divide by 2. No formula is used.
// O(8 k^2) per k, O(n^3) in total: fine for n up to a few hundred. Prints one answer per line.
#include <iostream>

using namespace std;

int main() {
    int n;
    cin >> n;
    const int dr[8] = {1, 2, 2, 1, -1, -2, -2, -1};
    const int dc[8] = {2, 1, -1, -2, -2, -1, 1, 2};
    for (int k = 1; k <= n; ++k) {
        long long seen = 0;                       // ordered pairs (cell, other cell) that do not attack
        for (int r = 0; r < k; ++r)
            for (int c = 0; c < k; ++c) {
                int attacked = 0;
                for (int m = 0; m < 8; ++m) {
                    int r2 = r + dr[m], c2 = c + dc[m];
                    if (0 <= r2 && r2 < k && 0 <= c2 && c2 < k) ++attacked;
                }
                seen += (long long)k * k - 1 - attacked;
            }
        cout << seen / 2 << '\n';
    }
    return 0;
}
