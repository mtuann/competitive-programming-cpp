// Brute force for CSES 1739 Forest Queries II: keep the grid, toggle a cell in O(1), count a rectangle
// by scanning it, O(n^2) per question.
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
        int type;
        cin >> type;
        if (type == 1) {
            int y, x;
            cin >> y >> x;
            char &c = g[y - 1][x - 1];
            c = c == '*' ? '.' : '*';
        } else {
            int y1, x1, y2, x2;
            cin >> y1 >> x1 >> y2 >> x2;
            long long cnt = 0;
            for (int y = y1; y <= y2; ++y)
                for (int x = x1; x <= x2; ++x) cnt += g[y - 1][x - 1] == '*';
            cout << cnt << '\n';
        }
    }
    return 0;
}
