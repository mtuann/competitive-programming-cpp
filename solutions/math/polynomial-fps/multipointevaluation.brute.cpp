// Brute force for Multipoint Evaluation: Horner's rule at every point, O(N M).
#include <iostream>
#include <vector>

using namespace std;

static const long long MOD = 998244353;
static long long pw(long long b, long long e) {
    long long r = 1;
    b %= MOD;
    for (; e > 0; e >>= 1, b = b * b % MOD)
        if (e & 1) r = r * b % MOD;
    return r;
}

int main() {
    int n, m;
    cin >> n >> m;
    vector<long long> c(n), p(m);
    for (auto& x : c) cin >> x;
    for (auto& x : p) cin >> x;
    for (int i = 0; i < m; ++i) {
        long long s = 0;
        for (int j = n - 1; j >= 0; --j) s = (s * p[i] + c[j]) % MOD;
        cout << s << (i + 1 < m ? ' ' : '\n');
    }
    (void)pw;
}
