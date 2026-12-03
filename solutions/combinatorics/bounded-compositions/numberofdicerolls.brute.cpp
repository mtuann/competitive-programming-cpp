// Brute force for LeetCode 1155 (input "n k target"): the plain dice-by-dice DP, every face tried,
// O(n * target * k); for n <= 6 and k^n <= 1e6 it enumerates every roll instead.
#include <iostream>
#include <vector>
using namespace std;

int main() {
    long long n, k, target;
    cin >> n >> k >> target;
    const long long MOD = 1000000007;
    long long total = 1;
    bool small = n <= 6;
    for (int i = 0; i < n && small; ++i) {
        total *= k;
        if (total > 1000000) small = false;
    }
    if (small) {
        long long cnt = 0;
        for (long long code = 0; code < total; ++code) {
            long long c = code, sum = 0;
            for (int i = 0; i < n; ++i) sum += c % k + 1, c /= k;
            if (sum == target) ++cnt;
        }
        cout << cnt % MOD << '\n';
        return 0;
    }
    vector<long long> dp(target + 1, 0);
    dp[0] = 1;
    for (int die = 0; die < n; ++die) {
        vector<long long> next(target + 1, 0);
        for (long long s = 0; s <= target; ++s)
            for (long long f = 1; f <= k && s + f <= target; ++f) next[s + f] = (next[s + f] + dp[s]) % MOD;
        dp = next;
    }
    cout << dp[target] << '\n';
    return 0;
}
