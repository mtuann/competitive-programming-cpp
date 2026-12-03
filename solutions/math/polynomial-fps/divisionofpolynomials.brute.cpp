// Brute force for Division of Polynomials: schoolbook long division from the top coefficient, O(N M).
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
    vector<long long> f(n), g(m);
    for (auto& x : f) cin >> x;
    for (auto& x : g) cin >> x;
    vector<long long> q(n >= m ? n - m + 1 : 0, 0);
    long long li = pw(g[m - 1], MOD - 2);
    for (int i = n - 1; i >= m - 1; --i) {
        long long c = f[i] * li % MOD;
        q[i - m + 1] = c;
        for (int j = 0; j < m; ++j) f[i - m + 1 + j] = ((f[i - m + 1 + j] - c * g[j]) % MOD + MOD) % MOD;
    }
    vector<long long> r(f.begin(), f.begin() + min(n, m - 1));
    while (!q.empty() && q.back() == 0) q.pop_back();
    while (!r.empty() && r.back() == 0) r.pop_back();
    cout << q.size() << ' ' << r.size() << '\n';
    for (size_t i = 0; i < q.size(); ++i) cout << q[i] << (i + 1 < q.size() ? " " : "");
    cout << '\n';
    for (size_t i = 0; i < r.size(); ++i) cout << r[i] << (i + 1 < r.size() ? " " : "");
    cout << '\n';
}
