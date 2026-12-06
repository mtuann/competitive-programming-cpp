// Brute force for AtCoder ABC351 G - Hash on Tree: after every update, compute f(n) for n = N, N-1, ..., 1
// straight from the statement (p_i < i, so children come after their parent), O(N) per query.
#include <iostream>
#include <vector>

using namespace std;
static constexpr long long MOD = 998244353;

int main() {
    int n, q;
    cin >> n >> q;
    vector<int> p(n + 1, 0);
    for (int i = 2; i <= n; ++i) cin >> p[i];
    vector<long long> A(n + 1);
    for (int i = 1; i <= n; ++i) cin >> A[i];
    while (q--) {
        int v;
        long long x;
        cin >> v >> x;
        A[v] = x;
        vector<long long> prod(n + 1, 1), f(n + 1);
        vector<bool> leaf(n + 1, true);
        for (int i = n; i >= 1; --i) {
            f[i] = leaf[i] ? A[i] : (A[i] + prod[i]) % MOD;
            if (i > 1) prod[p[i]] = prod[p[i]] * f[i] % MOD, leaf[p[i]] = false;
        }
        cout << f[1] << '\n';
    }
}
