// Template: matrix multiplication modulo a prime (cache-friendly i-k-j order, one % per 16 products),
//   plus the (min, +) product and the boolean product with bitset rows.
// Signal: C = A · B for dense matrices up to about 1000 x 1000 (one product, or a few), modulo a prime;
//   or the same loop in another semiring: shortest walks (min, +), reachability (or, and).
// Assumes: 0-based rows and columns, a matrix is vector<vector<long long>> with a[i][j] = row i, column j;
//   A is n x m and B is m x p (A[i].size() == B.size() == m >= 1); entries in [0, MOD) with MOD < 2^30, so a
//   product is below 2^60 and 16 of them (plus one residue) fit in unsigned long long.
//   min_plus: entries are lengths, INF (= unreachable) on missing entries, finite entries below INF / 2.
//   bool_mul: rows as bitset<MAXB>, p <= MAXB.
// Exposes: Mat, mat_mul(A, B), mat_mul_naive(A, B) (i-j-k, % on every product: the reference),
//   min_plus(A, B), bool_mul(A, B, m).
// Complexity: O(n m p) time (n^3 for square matrices), O(n p) extra memory for C plus one row of
//   p accumulators; bool_mul O(n m p / 64) time.
// Main trap: the i-j-k order walks B down a column (a cache miss per step at n = 1000), and a % on every
//   product costs more than the multiplication; reducing every 16 products is safe only for MOD < 2^30.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/matrix-multiplication/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/matrix-multiplication/matrixproduct/

#include <algorithm>
#include <bitset>
#include <iostream>
#include <vector>

using namespace std;

const long long MOD = 998244353;
using Mat = vector<vector<long long>>;

// C = A · B mod MOD. Row i of C is the sum over k of A[i][k] · (row k of B): the inner loop reads B[k] and
// acc left to right, so every cache line is used in full.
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
            if ((k & 15) == 15)  // 16 products added since the last reduction
                for (int j = 0; j < p; ++j) acc[j] %= MOD;
        }
        for (int j = 0; j < p; ++j) C[i][j] = acc[j] % MOD;
    }
    return C;
}

// The textbook order: C[i][j] = sum_k A[i][k] · B[k][j], one % per product. Slow, but obviously right.
Mat mat_mul_naive(const Mat& A, const Mat& B) {
    int n = A.size(), m = B.size(), p = B[0].size();
    Mat C(n, vector<long long>(p, 0));
    for (int i = 0; i < n; ++i)
        for (int j = 0; j < p; ++j)
            for (int k = 0; k < m; ++k) C[i][j] = (C[i][j] + A[i][k] * B[k][j]) % MOD;
    return C;
}

// (min, +) product: C[i][j] = min_k A[i][k] + B[k][j]. With A = B = edge lengths, C = shortest walks of 2 edges.
const long long INF = (long long)4e18;
Mat min_plus(const Mat& A, const Mat& B) {
    int n = A.size(), m = B.size(), p = B[0].size();
    Mat C(n, vector<long long>(p, INF));
    for (int i = 0; i < n; ++i)
        for (int k = 0; k < m; ++k) {
            if (A[i][k] >= INF) continue;
            for (int j = 0; j < p; ++j)
                if (B[k][j] < INF) C[i][j] = min(C[i][j], A[i][k] + B[k][j]);
        }
    return C;
}

// Boolean product: C[i][j] = OR_k (A[i][k] AND B[k][j]); row i of C is the OR of the rows k of B with A[i][k] = 1.
const int MAXB = 2048;
vector<bitset<MAXB>> bool_mul(const vector<bitset<MAXB>>& A, const vector<bitset<MAXB>>& B, int m) {
    vector<bitset<MAXB>> C(A.size());
    for (size_t i = 0; i < A.size(); ++i)
        for (int k = 0; k < m; ++k)
            if (A[i][k]) C[i] |= B[k];
    return C;
}

int main() {
    Mat A = {{1, 2, 3}, {4, 5, 6}};
    Mat B = {{7, 8}, {9, 10}, {11, 12}};
    Mat C = mat_mul(A, B);  // [[58, 64], [139, 154]]
    for (auto& row : C) {
        for (long long x : row) cout << x << ' ';
        cout << '\n';
    }
    return 0;
}
