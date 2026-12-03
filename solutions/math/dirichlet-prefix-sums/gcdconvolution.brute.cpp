// Brute force for Library Checker Gcd Convolution: the definition, O(n^2) gcd computations.
#include <iostream>
#include <numeric>
#include <vector>

using namespace std;

const long long MOD = 998244353LL;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    cin >> n;
    vector<long long> a(n + 1, 0), b(n + 1, 0), c(n + 1, 0);
    for (int i = 1; i <= n; ++i) cin >> a[i];
    for (int i = 1; i <= n; ++i) cin >> b[i];

    for (int i = 1; i <= n; ++i)
        for (int j = 1; j <= n; ++j) {
            int g = std::gcd(i, j);
            c[g] = (c[g] + a[i] * b[j]) % MOD;
        }

    for (int k = 1; k <= n; ++k) cout << c[k] << " \n"[k == n];
    return 0;
}
