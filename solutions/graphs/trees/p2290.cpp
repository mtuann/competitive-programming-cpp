// Problem: [HNOI2004] 树的计数 (counting trees with given degrees)
// Judge: Luogu
// Source URL: https://www.luogu.com.cn/problem/P2290
// Topic: trees, Prüfer code, multinomial coefficients
// Idea: a vertex occurs deg(v) - 1 times in the Prüfer code, so the trees with degrees d_1..d_n are in bijection
// with the sequences of length n - 2 in which v occurs d_v - 1 times: (n - 2)! / prod (d_v - 1)! of them.
// That needs every d_v >= 1 and sum (d_v - 1) = n - 2; otherwise the answer is 0. For n = 1 the only tree is the
// single vertex, of degree 0. The answer fits in 10^17 but (n - 2)! does not: count the exponent of every prime
// in the numerator minus the denominator (Legendre), then multiply; every partial product divides the answer.
// Indices: vertices 1..n as in the input.

#include <iostream>
#include <vector>

using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> d(n);  // the statement gives no bound on d_i
    for (long long& x : d) cin >> x;
    if (n == 1) {
        cout << (d[0] == 0 ? 1 : 0) << '\n';
        return 0;
    }
    long long total = 0;
    for (long long x : d) {
        if (x < 1) {
            cout << 0 << '\n';
            return 0;
        }
        total += x - 1;
    }
    if (total != n - 2) {
        cout << 0 << '\n';
        return 0;
    }
    // exponent of prime p in m! (Legendre): m/p + m/p^2 + ...
    auto legendre = [](int m, int p) {
        int e = 0;
        for (; m; m /= p) e += m / p;
        return e;
    };
    long long ans = 1;
    for (int p = 2; p <= n; ++p) {
        bool prime = true;
        for (int q = 2; q * q <= p; ++q)
            if (p % q == 0) prime = false;
        if (!prime) continue;
        int e = legendre(n - 2, p);
        for (long long x : d) e -= legendre(static_cast<int>(x - 1), p);  // here 1 <= x <= n - 1
        while (e-- > 0) ans *= p;
    }
    cout << ans << '\n';
    return 0;
}
