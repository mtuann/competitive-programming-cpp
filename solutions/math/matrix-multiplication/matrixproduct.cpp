// Problem: Matrix Product
// Judge: Library Checker
// Source URL: https://judge.yosupo.jp/problem/matrix_product
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/matrix-multiplication/matrixproduct/
// Limits: 1 <= N, M, K <= 1024; 0 <= a_ij, b_ij < 998244353; print C = A · B mod 998244353; 10 s.
// mat_mul of templates/math/matrix-multiplication.cpp: i-k-j order, one % per 16 products
// (0-based rows and columns; the statement's a_11 is A[0][0]). Up to 2 * 1024^2 numbers in and 1024^2
// out, so input and output go through one buffer each.

#include <algorithm>
#include <cstdio>
#include <vector>

using namespace std;

const long long MOD = 998244353;
using Mat = vector<vector<long long>>;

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

static char ibuf[1 << 25];
size_t ipos = 0, ilen = 0;
long long read_int() {
    while (ipos < ilen && (ibuf[ipos] < '0' || ibuf[ipos] > '9')) ++ipos;
    long long x = 0;
    while (ipos < ilen && ibuf[ipos] >= '0' && ibuf[ipos] <= '9') x = x * 10 + (ibuf[ipos++] - '0');
    return x;
}

int main() {
    ilen = fread(ibuf, 1, sizeof(ibuf), stdin);
    int n = read_int(), m = read_int(), p = read_int();
    Mat A(n, vector<long long>(m)), B(m, vector<long long>(p));
    for (auto& row : A)
        for (auto& x : row) x = read_int();
    for (auto& row : B)
        for (auto& x : row) x = read_int();
    Mat C = mat_mul(A, B);
    vector<char> out;
    out.reserve((size_t)n * p * 11);
    char tmp[24];
    for (int i = 0; i < n; ++i)
        for (int j = 0; j < p; ++j) {
            long long v = C[i][j];
            int len = 0;
            do tmp[len++] = char('0' + v % 10), v /= 10;
            while (v);
            while (len) out.push_back(tmp[--len]);
            out.push_back(j + 1 < p ? ' ' : '\n');
        }
    fwrite(out.data(), 1, out.size(), stdout);
    return 0;
}
