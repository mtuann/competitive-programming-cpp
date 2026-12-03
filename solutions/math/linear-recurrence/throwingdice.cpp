// Problem: Throwing Dice
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1096
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/linear-recurrence/throwingdice/
// Limits: 1 <= n <= 1e18; print the number of ordered dice sequences with sum n, modulo 1e9+7.
// f(s) = f(s-1) + ... + f(s-6), f(0) = 1, f(negative) = 0, so f(0..5) = 1, 1, 2, 4, 8, 16.
// Matrix code and nth_term are the ones from templates/math/matrix-exponentiation.cpp.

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

vector<long long> multiply_vec(const Matrix& mat, const vector<long long>& vec) {
    vector<long long> result(mat.n, 0);
    for (int i = 0; i < mat.n; ++i) {
        for (int j = 0; j < mat.n; ++j) {
            result[i] = (result[i] + (long long)((__int128)mat.a[i][j] * vec[j] % MOD)) % MOD;
        }
    }
    return result;
}

// f(n) for f(i) = c[0]·f(i-1) + ... + c[k-1]·f(i-k), given init = f(0..k-1).
long long nth_term(const vector<long long>& c, const vector<long long>& init, long long n) {
    int k = (int)c.size();
    if (n < k) return init[n] % MOD;
    Matrix T(k);  // companion matrix
    for (int j = 0; j < k; ++j) T.a[0][j] = c[j] % MOD;  // first row: the recurrence
    for (int i = 1; i < k; ++i) T.a[i][i - 1] = 1;       // other rows: shift the window down
    vector<long long> s(k);                               // S(k-1) = (f(k-1), ..., f(0))
    for (int i = 0; i < k; ++i) s[i] = init[k - 1 - i] % MOD;
    return multiply_vec(mat_pow(T, n - (k - 1)), s)[0];  // S(n) = T^(n-k+1) · S(k-1)
}

int main() {
    long long n;
    cin >> n;
    cout << nth_term({1, 1, 1, 1, 1, 1}, {1, 1, 2, 4, 8, 16}, n) << '\n';
    return 0;
}
