// Problem: System of Linear Equations
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/3154
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/gaussian-elimination/systemoflinearequations/
// Gauss-Jordan elimination modulo the prime 10^9 + 7 (templates/math/gaussian-elimination-mod-prime.cpp):
// any solution with free variables = 0, or -1. n, m <= 500: at most about 6.3 * 10^7 multiply-mods.

#include <iostream>
#include <utility>
#include <vector>

using namespace std;

static const long long MOD = 1000000007;

long long pow_mod(long long a, long long e, long long mod) {
    long long result = 1 % mod;
    a %= mod;
    while (e > 0) {
        if (e & 1) result = result * a % mod;
        a = a * a % mod;
        e >>= 1;
    }
    return result;
}

struct GaussResult {
    int status;  // 0 = no solution, 1 = unique, 2 = many
    int rank;
    vector<long long> x;
    vector<int> where;
};

GaussResult gauss_mod_prime(vector<vector<long long>> a, long long mod) {
    const int n = (int)a.size();
    const int m = (int)a[0].size() - 1;
    vector<int> where(m, -1);
    int row = 0;
    for (int col = 0; col < m && row < n; ++col) {
        int sel = row;
        while (sel < n && a[sel][col] == 0) ++sel;
        if (sel == n) continue;
        swap(a[sel], a[row]);
        long long inv = pow_mod(a[row][col], mod - 2, mod);
        for (int j = col; j <= m; ++j) a[row][j] = a[row][j] * inv % mod;
        for (int i = 0; i < n; ++i) {
            if (i == row || a[i][col] == 0) continue;
            long long factor = a[i][col];
            for (int j = col; j <= m; ++j) a[i][j] = (a[i][j] - factor * a[row][j] % mod + mod) % mod;
        }
        where[col] = row;
        ++row;
    }
    for (int i = row; i < n; ++i)
        if (a[i][m] != 0) return {0, row, {}, where};
    vector<long long> x(m, 0);
    for (int c = 0; c < m; ++c)
        if (where[c] != -1) x[c] = a[where[c]][m];
    return {row < m ? 2 : 1, row, x, where};
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    cin >> n >> m;
    vector<vector<long long>> a(n, vector<long long>(m + 1));
    for (auto& r : a)
        for (auto& v : r) cin >> v;  // 0 <= v < MOD already
    GaussResult res = gauss_mod_prime(a, MOD);
    if (res.status == 0) {
        cout << -1 << '\n';
        return 0;
    }
    for (int j = 0; j < m; ++j) cout << res.x[j] << (j + 1 < m ? ' ' : '\n');
    return 0;
}
