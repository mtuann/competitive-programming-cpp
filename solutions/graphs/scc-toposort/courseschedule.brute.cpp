// Brute force for CSES 1679 Course Schedule, independent of Kahn's algorithm:
// transitive closure by Floyd-Warshall (O(n^3)); a cycle exists iff some course reaches itself.
// Otherwise sort the courses by their number of ancestors: an edge a -> b gives anc(a) a strict subset of anc(b).
#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<vector<char>> r(n + 1, vector<char>(n + 1, 0));
    for (int i = 0; i < m; ++i) {
        int a, b;
        cin >> a >> b;
        r[a][b] = 1;
    }
    for (int k = 1; k <= n; ++k)
        for (int i = 1; i <= n; ++i)
            for (int j = 1; j <= n; ++j)
                if (r[i][k] && r[k][j]) r[i][j] = 1;
    for (int v = 1; v <= n; ++v)
        if (r[v][v]) {
            cout << "IMPOSSIBLE\n";
            return 0;
        }
    vector<int> anc(n + 1, 0), ord;
    for (int v = 1; v <= n; ++v) {
        ord.push_back(v);
        for (int u = 1; u <= n; ++u) anc[v] += r[u][v];
    }
    stable_sort(ord.begin(), ord.end(), [&](int a, int b) { return anc[a] < anc[b]; });
    for (int i = 0; i < n; ++i) cout << ord[i] << (i + 1 < n ? ' ' : '\n');
    return 0;
}
