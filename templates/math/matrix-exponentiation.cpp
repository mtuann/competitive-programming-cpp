// Template: matrix exponentiation for linear recurrences
// Signal: f(i) = c_1·f(i-1) + ... + c_k·f(i-k) (or one fixed linear transition) and n up to 1e18, modulo MOD.
// Assumes: 0-based rows and columns; square k x k matrices with entries in [0, MOD), MOD < 2^62
//   (products go through __int128); the state vector is newest-first: S(i) = (f(i), f(i-1), ..., f(i-k+1)).
//   nth_term: c[j] multiplies f(i-1-j) (c[0] is the coefficient of f(i-1)); init[i] = f(i) for i = 0..k-1
//   (a table indexed by the value i); n >= 0.
// Exposes: Matrix(k, ident), operator*, mat_pow(base, e), multiply_vec(mat, vec), nth_term(c, init, n).
// Complexity: O(k^3 log e) time for mat_pow (about 2·log2(e) products), O(k^2) memory (a few matrices).
// Main trap: a state vector whose order does not match the rows of the matrix, or an exponent off by one.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/linear-recurrence/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/linear-recurrence/throwingdice/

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
    Matrix fib(2);
    fib.a[0][0] = 1, fib.a[0][1] = 1;
    fib.a[1][0] = 1, fib.a[1][1] = 0;
    vector<long long> state = {1, 0};                            // S(1) = (F1, F0)
    vector<long long> ans = multiply_vec(mat_pow(fib, 9), state);  // S(10) = (F10, F9)
    cout << ans[0] << ' ' << nth_term({1, 1}, {0, 1}, 10) << '\n';  // 55 55
    return 0;
}
