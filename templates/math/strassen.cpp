// Template: Strassen matrix multiplication modulo a prime (7 half-size products instead of 8)
// Signal: reading / experiments: square products of size well above 1000, where O(n^2.807) beats the plain
//   O(n^3) loop; in contests the i-k-j loop (matrix-multiplication.cpp) is almost always enough.
// Assumes: 0-based rows and columns, square n x n matrices as vector<vector<long long>>, entries in [0, MOD),
//   MOD < 2^30; strassen() pads to s = base * 2^k (base <= STRASSEN_CUTOFF) and cuts the result back to n x n.
// Exposes: strassen(A, B), and mat_mul(A, B) (the i-k-j base case, same as matrix-multiplication.cpp).
// Complexity: O(n^log2(7)) = O(n^2.807) time; O(n^2) memory (the blocks of one call plus those of the
//   calls still open on the recursion path: 4/3 of the top level), recursion depth log2(s / base).
// Main trap: a sign error in one of the 7 products or 4 sums (test against mat_mul on random matrices), and a
//   cutoff that is too small: at 32 the extra additions make it slower than mat_mul (measured).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/matrix-multiplication/

#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

const long long MOD = 998244353;
using Mat = vector<vector<long long>>;
int STRASSEN_CUTOFF = 256;  // measured on the topic page (flat from 128 to 512); the test also uses 1, 2, 4, 8

Mat mat_mul(const Mat& A, const Mat& B) {
    int n = A.size(), m = B.size(), p = B[0].size();
    Mat C(n, vector<long long>(p));
    vector<unsigned long long> acc(p);
    for (int i = 0; i < n; ++i) {
        fill(acc.begin(), acc.end(), 0);
        for (int k = 0; k < m; ++k) {
            unsigned long long x = A[i][k];
            const long long* b = B[k].data();
            for (int j = 0; j < p; ++j) acc[j] += x * b[j];
            if ((k & 15) == 15)
                for (int j = 0; j < p; ++j) acc[j] %= MOD;
        }
        for (int j = 0; j < p; ++j) C[i][j] = acc[j] % MOD;
    }
    return C;
}

static Mat add(const Mat& X, const Mat& Y, int sign) {  // X + Y or X - Y, mod MOD
    int n = X.size();
    Mat Z(n, vector<long long>(n));
    for (int i = 0; i < n; ++i)
        for (int j = 0; j < n; ++j) {
            long long v = sign > 0 ? X[i][j] + Y[i][j] : X[i][j] - Y[i][j] + MOD;
            Z[i][j] = v >= MOD ? v - MOD : v;
        }
    return Z;
}

static Mat block(const Mat& X, int r, int c, int h) {  // the h x h block starting at (r, c)
    Mat Z(h, vector<long long>(h));
    for (int i = 0; i < h; ++i) copy(X[r + i].begin() + c, X[r + i].begin() + c + h, Z[i].begin());
    return Z;
}

static Mat strassen_rec(const Mat& A, const Mat& B) {
    int n = A.size();
    if (n <= STRASSEN_CUTOFF) return mat_mul(A, B);
    int h = n / 2;
    Mat A11 = block(A, 0, 0, h), A12 = block(A, 0, h, h), A21 = block(A, h, 0, h), A22 = block(A, h, h, h);
    Mat B11 = block(B, 0, 0, h), B12 = block(B, 0, h, h), B21 = block(B, h, 0, h), B22 = block(B, h, h, h);
    Mat M1 = strassen_rec(add(A11, A22, +1), add(B11, B22, +1));
    Mat M2 = strassen_rec(add(A21, A22, +1), B11);
    Mat M3 = strassen_rec(A11, add(B12, B22, -1));
    Mat M4 = strassen_rec(A22, add(B21, B11, -1));
    Mat M5 = strassen_rec(add(A11, A12, +1), B22);
    Mat M6 = strassen_rec(add(A21, A11, -1), add(B11, B12, +1));
    Mat M7 = strassen_rec(add(A12, A22, -1), add(B21, B22, +1));
    Mat C11 = add(add(M1, M4, +1), add(M7, M5, -1), +1);  // M1 + M4 - M5 + M7
    Mat C12 = add(M3, M5, +1);                             // M3 + M5
    Mat C21 = add(M2, M4, +1);                             // M2 + M4
    Mat C22 = add(add(M1, M2, -1), add(M3, M6, +1), +1);  // M1 - M2 + M3 + M6
    Mat C(n, vector<long long>(n));
    for (int i = 0; i < h; ++i)
        for (int j = 0; j < h; ++j) {
            C[i][j] = C11[i][j], C[i][j + h] = C12[i][j];
            C[i + h][j] = C21[i][j], C[i + h][j + h] = C22[i][j];
        }
    return C;
}

// A · B for square n x n matrices: pad to s = base * 2^k with base <= STRASSEN_CUTOFF, multiply, cut back.
Mat strassen(const Mat& A, const Mat& B) {
    int n = A.size(), k = 0;
    while ((n + (1 << k) - 1) >> k > STRASSEN_CUTOFF) ++k;
    int s = ((n + (1 << k) - 1) >> k) << k;
    Mat PA(s, vector<long long>(s, 0)), PB = PA;
    for (int i = 0; i < n; ++i)
        for (int j = 0; j < n; ++j) PA[i][j] = A[i][j], PB[i][j] = B[i][j];
    Mat PC = strassen_rec(PA, PB);
    Mat C(n, vector<long long>(n));
    for (int i = 0; i < n; ++i) copy(PC[i].begin(), PC[i].begin() + n, C[i].begin());
    return C;
}

int main() {
    STRASSEN_CUTOFF = 1;  // recurse down to 1 x 1 blocks on this tiny example
    Mat A = {{1, 2}, {3, 4}}, B = {{5, 6}, {7, 8}};
    Mat C = strassen(A, B);  // [[19, 22], [43, 50]]
    cout << C[0][0] << ' ' << C[0][1] << '\n' << C[1][0] << ' ' << C[1][1] << '\n';
    return 0;
}
