// Brute force for CSES 1192 Counting Rooms: label propagation. Every floor cell starts with its own
// label; repeat "take the smallest label among the cell and its floor neighbours" until nothing
// changes, then count the distinct labels. O((n * m)^2) in the worst case; no traversal, no stack.
#include <iostream>
#include <set>
#include <string>
#include <vector>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<string> g(n);
    for (auto &row : g) cin >> row;
    vector<vector<int>> label(n, vector<int>(m, -1));
    for (int r = 0; r < n; ++r)
        for (int c = 0; c < m; ++c)
            if (g[r][c] == '.') label[r][c] = r * m + c;
    for (bool changed = true; changed;) {
        changed = false;
        for (int r = 0; r < n; ++r)
            for (int c = 0; c < m; ++c) {
                if (g[r][c] != '.') continue;
                int best = label[r][c];
                if (r > 0 && g[r - 1][c] == '.') best = min(best, label[r - 1][c]);
                if (r + 1 < n && g[r + 1][c] == '.') best = min(best, label[r + 1][c]);
                if (c > 0 && g[r][c - 1] == '.') best = min(best, label[r][c - 1]);
                if (c + 1 < m && g[r][c + 1] == '.') best = min(best, label[r][c + 1]);
                if (best < label[r][c]) label[r][c] = best, changed = true;
            }
    }
    set<int> rooms;
    for (int r = 0; r < n; ++r)
        for (int c = 0; c < m; ++c)
            if (g[r][c] == '.') rooms.insert(label[r][c]);
    cout << rooms.size() << '\n';
    return 0;
}
