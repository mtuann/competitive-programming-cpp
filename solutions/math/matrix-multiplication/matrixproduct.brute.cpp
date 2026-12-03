// Brute force for Matrix Product: the definition C[i][j] = sum_k A[i][k] · B[k][j] in the i-j-k order,
// accumulated exactly in unsigned __int128 and reduced once (shares no reduction schedule with the solution).
#include <iostream>
#include <vector>
using namespace std;
int main() {
    const unsigned long long MOD = 998244353;
    int n, m, p;
    cin >> n >> m >> p;
    vector<vector<unsigned long long>> A(n, vector<unsigned long long>(m)), B(m, vector<unsigned long long>(p));
    for (auto& r : A)
        for (auto& x : r) cin >> x;
    for (auto& r : B)
        for (auto& x : r) cin >> x;
    for (int i = 0; i < n; ++i) {
        for (int j = 0; j < p; ++j) {
            unsigned __int128 s = 0;
            for (int k = 0; k < m; ++k) s += (unsigned __int128)A[i][k] * B[k][j];
            cout << (unsigned long long)(s % MOD) << (j + 1 < p ? ' ' : '\n');
        }
    }
    return 0;
}
