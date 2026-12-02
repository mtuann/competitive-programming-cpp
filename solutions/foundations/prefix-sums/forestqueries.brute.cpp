// Brute force for CSES 1652 Forest Queries: count the trees of every query rectangle cell by cell.
// O(n^2 * q): too slow for the real limits, but obviously correct, so we trust it on small tests.
#include <iostream>
#include <string>
#include <vector>

using namespace std;

int main() {
    int n, q;
    cin >> n >> q;
    vector<string> g(n);
    for (auto &row : g) cin >> row;
    while (q--) {
        int y1, x1, y2, x2;
        cin >> y1 >> x1 >> y2 >> x2;
        int count = 0;
        for (int y = y1; y <= y2; ++y)
            for (int x = x1; x <= x2; ++x)
                if (g[y - 1][x - 1] == '*') ++count;
        cout << count << '\n';
    }
    return 0;
}
