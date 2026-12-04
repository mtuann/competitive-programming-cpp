// Problem: Luogu P6657 - 【模板】LGV 引理 (LGV Lemma)
// Judge: Luogu (https://www.luogu.com.cn/problem/P6657)
// Topic: LGV lemma (determinant part of templates/math/lgv-lemma.cpp, used verbatim)
// Input: T <= 5 tests; each: n m (2 <= n <= 1e6, 1 <= m <= 100), then m lines "a_i b_i" with a and b non-decreasing.
// Output: the number of ways to move piece i from (a_i, 1) to (b_i, n), steps (x + 1, y) or (x, y + 1), with no two
//         pieces' paths sharing a cell, modulo 998244353.
// Idea: e[i][j] = paths (a_i, 1) -> (b_j, n) = C(b_j - a_i + n - 1, n - 1); sources and sinks are both ordered left to
//       right on the board, so only the identity permutation admits disjoint paths and det(e) is the answer.

#include <cstdio>
#include <utility>
#include <vector>

using namespace std;

using Mat = vector<vector<long long>>;

long long lgv_pow(long long a, long long e, long long mod) {
    long long r = 1 % mod;
    for (a %= mod; e > 0; e >>= 1, a = a * a % mod)
        if (e & 1) r = r * a % mod;
    return r;
}

long long lgv_det(Mat a, long long p) {  // determinant modulo a prime, O(k^3)
    int k = static_cast<int>(a.size());
    long long det = 1 % p;
    for (int c = 0; c < k; ++c) {
        int piv = c;
        while (piv < k && a[piv][c] == 0) ++piv;
        if (piv == k) return 0;
        if (piv != c) swap(a[piv], a[c]), det = (p - det) % p;
        det = det * a[c][c] % p;
        long long inv = lgv_pow(a[c][c], p - 2, p);
        for (int r = c + 1; r < k; ++r) {
            long long f = a[r][c] * inv % p;
            for (int j = c; j < k && f; ++j) a[r][j] = ((a[r][j] - f * a[c][j]) % p + p) % p;
        }
    }
    return det;
}

int main() {
    const long long P = 998244353LL;
    const int MAXF = 2000005;
    vector<long long> fact(MAXF), inv_fact(MAXF);
    fact[0] = 1;
    for (int i = 1; i < MAXF; ++i) fact[i] = fact[i - 1] * i % P;
    inv_fact[MAXF - 1] = lgv_pow(fact[MAXF - 1], P - 2, P);
    for (int i = MAXF - 1; i > 0; --i) inv_fact[i - 1] = inv_fact[i] * i % P;
    auto binom = [&](int a, int b) { return (b < 0 || b > a) ? 0LL : fact[a] * inv_fact[b] % P * inv_fact[a - b] % P; };
    int T;
    if (scanf("%d", &T) != 1) return 0;
    while (T--) {
        int n, m;
        scanf("%d %d", &n, &m);
        vector<int> a(m), b(m);
        for (int i = 0; i < m; ++i) scanf("%d %d", &a[i], &b[i]);
        Mat e(m, vector<long long>(m));
        for (int i = 0; i < m; ++i)
            for (int j = 0; j < m; ++j) e[i][j] = b[j] < a[i] ? 0 : binom(b[j] - a[i] + n - 1, n - 1);
        printf("%lld\n", lgv_det(e, P));
    }
    return 0;
}
