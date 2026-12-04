// Problem: Graph Paths I
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1723
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/linear-recurrence/graphpathsi/
// Limits: 1 <= n <= 100, 1 <= m <= n(n-1), 1 <= k <= 1e9; count the walks ("paths") from node 1 to node n
// with exactly k edges, modulo 1e9+7.
// Idea: A[a][b] = number of edges a -> b; (A^k)[1][n] counts the walks of length k (one more edge is one
// more matrix product). 2·log2(k) <= 60 products of 100 x 100 matrices: about 6·10^7 multiply-adds.
// Node v is row / column v - 1 of the matrix (the template's matrices are 0-based).
// Matrix and mat_pow are the ones from templates/math/matrix-exponentiation.cpp.

#include <iostream>
#include <vector>

using namespace std;

const long long MOD = 1000000007LL;

struct Matrix {
    int n;
    vector<vector<long long>> a;

    Matrix(int n, bool ident = false) : n(n), a(n, vector<long long>(n, 0)) {
        if (ident) {
            for (int i = 0; i < n; ++i) a[i][i] = 1;
        }
    }

    Matrix operator*(const Matrix& other) const {
        Matrix result(n);
        for (int i = 0; i < n; ++i) {
            for (int k = 0; k < n; ++k) {
                if (a[i][k] == 0) continue;
                for (int j = 0; j < n; ++j) {
                    result.a[i][j] = (result.a[i][j] + (long long)((__int128)a[i][k] * other.a[k][j] % MOD)) % MOD;
                }
            }
        }
        return result;
    }
};

// base^e by repeated squaring: result collects the powers base^(2^b) of the set bits b of e.
Matrix mat_pow(Matrix base, long long e) {
    Matrix result(base.n, true);
    while (e > 0) {
        if (e & 1) result = result * base;
        base = base * base;
        e >>= 1;
    }
    return result;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    long long k;
    cin >> n >> m >> k;
    Matrix A(n);
    for (int i = 0; i < m; ++i) {
        int a, b;
        cin >> a >> b;
        A.a[a - 1][b - 1] += 1;  // repeated edges count separately
    }
    cout << mat_pow(A, k).a[0][n - 1] << '\n';
    return 0;
}
