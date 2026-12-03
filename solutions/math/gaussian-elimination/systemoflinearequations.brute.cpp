// Brute force for CSES 3154 System of Linear Equations, written differently from the solution:
// forward elimination to row echelon form (zeros only below the pivots), the solvability test of
// Rouche-Capelli (rank A = rank [A | b]), then back substitution from the last pivot upwards.
// A full search over (10^9 + 7)^m assignments is impossible, so this is an independent second
// implementation; the checker verifies every printed assignment by substitution.
#include <iostream>
#include <vector>
using namespace std;
const long long P = 1000000007;
long long pw(long long a, long long e) {
    long long r = 1;
    for (a %= P; e; e >>= 1, a = a * a % P)
        if (e & 1) r = r * a % P;
    return r;
}
int main() {
    int n, m;
    cin >> n >> m;
    vector<vector<long long>> a(n, vector<long long>(m + 1));
    for (auto& r : a)
        for (auto& v : r) cin >> v;
    vector<int> pivcol;  // pivcol[r] = column of the pivot of row r
    int r = 0;
    for (int c = 0; c < m && r < n; ++c) {
        int s = -1;
        for (int i = r; i < n; ++i)
            if (a[i][c] % P != 0) { s = i; break; }
        if (s < 0) continue;
        swap(a[s], a[r]);
        for (int i = r + 1; i < n; ++i) {
            long long f = a[i][c] * pw(a[r][c], P - 2) % P;
            for (int j = 0; j <= m; ++j) a[i][j] = ((a[i][j] - f * a[r][j]) % P + P) % P;
        }
        pivcol.push_back(c);
        ++r;
    }
    for (int i = r; i < n; ++i)
        if (a[i][m] != 0) { cout << -1 << '\n'; return 0; }
    vector<long long> x(m, 0);
    for (int i = r - 1; i >= 0; --i) {
        int c = pivcol[i];
        long long s = a[i][m];
        for (int j = c + 1; j < m; ++j) s = ((s - a[i][j] * x[j]) % P + P) % P;
        x[c] = s * pw(a[i][c], P - 2) % P;
    }
    for (int j = 0; j < m; ++j) cout << x[j] << (j + 1 < m ? ' ' : '\n');
}
