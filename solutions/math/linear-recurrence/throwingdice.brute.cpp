// Brute force for CSES Throwing Dice: the plain DP f(s) = f(s-1) + ... + f(s-6) over s = 1..n,
// f(0) = 1, mod 1e9+7. O(n) time, so only for n up to a few million.
#include <iostream>
#include <vector>

using namespace std;

int main() {
    long long n;
    cin >> n;
    const long long MOD = 1000000007LL;
    vector<long long> f(n + 1, 0);
    f[0] = 1;
    for (long long s = 1; s <= n; ++s)
        for (int d = 1; d <= 6 && d <= s; ++d) f[s] = (f[s] + f[s - d]) % MOD;
    cout << f[n] << '\n';
    return 0;
}
