// Brute force for Library Checker Enumerate Triangles: every triple a < b < c checked in an adjacency matrix,
// O(n^3) time and O(n^2) memory; only for small n. Vertices stay 0-based as in the input.
#include <iostream>
#include <vector>

using namespace std;

int main() {
    const long long MOD = 998244353;
    int n, m;
    cin >> n >> m;
    vector<long long> x(n);
    for (auto& v : x) cin >> v;
    vector<vector<char>> A(n, vector<char>(n, 0));
    for (int i = 0; i < m; ++i) {
        int u, v;
        cin >> u >> v;
        A[u][v] = A[v][u] = 1;
    }
    long long ans = 0;
    for (int a = 0; a < n; ++a)
        for (int b = a + 1; b < n; ++b)
            if (A[a][b])
                for (int c = b + 1; c < n; ++c)
                    if (A[a][c] && A[b][c]) ans = (ans + x[a] * x[b] % MOD * x[c]) % MOD;
    cout << ans << '\n';
}
