// Brute force for Luogu P4298 [CTSC2008] River: reachability by Floyd-Warshall, then every subset of the
// junctions: keep the antichains (no chosen junction reaches another), take the largest size K, print one largest
// antichain, and mark every junction that lies in some antichain of size K. O(2^n * n^2); fine for n <= 12.
#include <iostream>
#include <string>
#include <vector>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<vector<char>> r(n, vector<char>(n, 0));
    for (int i = 0; i < m; ++i) {
        int u, v;
        cin >> u >> v;
        r[u - 1][v - 1] = 1;
    }
    for (int k = 0; k < n; ++k)
        for (int i = 0; i < n; ++i)
            for (int j = 0; j < n; ++j)
                if (r[i][k] && r[k][j]) r[i][j] = 1;
    int K = 0, bestMask = 0, possible = 0;
    vector<char> anti(1 << n, 0);
    for (int mask = 1; mask < (1 << n); ++mask) {
        bool ok = true;
        for (int a = 0; a < n && ok; ++a)
            for (int b = 0; b < n && ok; ++b)
                if ((mask >> a & 1) && (mask >> b & 1) && r[a][b]) ok = false;
        anti[mask] = ok;
        if (ok && __builtin_popcount(mask) > K) K = __builtin_popcount(mask), bestMask = mask;
    }
    for (int mask = 1; mask < (1 << n); ++mask)
        if (anti[mask] && __builtin_popcount(mask) == K) possible |= mask;
    string a(n, '0'), b(n, '0');
    for (int v = 0; v < n; ++v) {
        if (bestMask >> v & 1) a[v] = '1';
        if (possible >> v & 1) b[v] = '1';
    }
    cout << K << '\n' << a << '\n' << b << '\n';
    return 0;
}
