// Brute force for The Child and Binary Tree: f_0 = 1 (the empty tree), f_s = sum over the root weight c and the
// left subtree weight i of f_i f_(s - c - i), O(n m^2) (small inputs only).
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
    vector<int> c(n);
    for (int& x : c) cin >> x;
    vector<long long> f(m + 1, 0);
    f[0] = 1;
    for (int s = 1; s <= m; ++s)
        for (int w : c)
            for (int i = 0; i + w <= s; ++i) f[s] = (f[s] + f[i] * f[s - w - i]) % MOD;
    for (int s = 1; s <= m; ++s) cout << f[s] << '\n';
    (void)pw;
}
