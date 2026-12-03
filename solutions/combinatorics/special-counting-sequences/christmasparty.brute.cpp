// Brute force for CSES Christmas Party: inclusion-exclusion D(n) = sum_j (-1)^j C(n, j) (n - j)!,
// with C(n, j) from Pascal's triangle (one row at a time, no inverses). O(n^2). Small inputs only.
#include <iostream>
#include <vector>
using namespace std;

int main() {
    const long long MOD = 1000000007;
    int n;
    cin >> n;
    vector<long long> row(1, 1);                         // row n of Pascal's triangle
    for (int i = 1; i <= n; ++i) {
        vector<long long> next(i + 1, 1);
        for (int j = 1; j < i; ++j) next[j] = (row[j - 1] + row[j]) % MOD;
        row = next;
    }
    vector<long long> fact(n + 1, 1);
    for (int i = 1; i <= n; ++i) fact[i] = fact[i - 1] * i % MOD;
    long long ans = 0;
    for (int j = 0; j <= n; ++j) {
        long long term = row[j] * fact[n - j] % MOD;     // permutations fixing a chosen set of j children
        ans = (ans + (j % 2 ? MOD - term : term)) % MOD;
    }
    cout << ans << '\n';
    return 0;
}
