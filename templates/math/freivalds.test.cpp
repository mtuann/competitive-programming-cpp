// Stress test: freivalds accepts every true product and rejects products with one, a few or many wrong entries
// (with 2 rounds and MOD near 1e9 a false accept has probability below 1e-17; the test would fail if one happened).
// Also the 0/1-vector version on the topic page's counterexample: r = (1, 1) misses an error that sums to zero.
#define main template_demo_main
#include "freivalds.cpp"
#undef main

#include <cassert>

static mt19937_64 g(99);
static Mat rnd_mat(int r, int c) {
    Mat a(r, vector<long long>(c));
    for (auto& row : a)
        for (auto& x : row) x = (long long)(g() % MOD);
    return a;
}
static Mat naive(const Mat& A, const Mat& B) {
    Mat C(A.size(), vector<long long>(B[0].size(), 0));
    for (size_t i = 0; i < A.size(); ++i)
        for (size_t j = 0; j < B[0].size(); ++j)
            for (size_t k = 0; k < B.size(); ++k) C[i][j] = (C[i][j] + A[i][k] * B[k][j]) % MOD;
    return C;
}

int main() {
    assert(freivalds({{1, 2}, {3, 4}}, {{5, 6}, {7, 8}}, {{19, 22}, {43, 50}}));
    assert(!freivalds({{1, 2}, {3, 4}}, {{5, 6}, {7, 8}}, {{19, 22}, {43, 51}}));
    for (int it = 0; it < 300; ++it) {
        int n = 1 + g() % 25, m = 1 + g() % 25, p = 1 + g() % 25;
        Mat A = rnd_mat(n, m), B = rnd_mat(m, p), C = naive(A, B);
        assert(freivalds(A, B, C));
        int wrong = 1 + g() % 3;
        if (it % 5 == 0) wrong = n * p;  // many wrong entries
        for (int w = 0; w < wrong; ++w) {
            int i = g() % n, j = g() % p;
            C[i][j] = (C[i][j] + 1 + g() % (MOD - 1)) % MOD;  // always changes the entry
        }
        assert(!freivalds(A, B, C));
    }
    // Counterexample of the page: the error matrix D = [[1, -1], [0, 0]] has D · (1, 1) = 0, so the all-ones vector
    // cannot see it; a random r sees it unless r0 == r1.
    {
        Mat A = {{1, 0}, {0, 1}}, B = {{1, 2}, {3, 4}}, C = {{2, 1}, {3, 4}};  // C = A · B + D
        vector<long long> ones = {1, 1};
        assert(mul_vec(A, mul_vec(B, ones)) == mul_vec(C, ones));  // fooled
        assert(!freivalds(A, B, C));
    }
    cout << "freivalds: all tests passed\n";
    return 0;
}
