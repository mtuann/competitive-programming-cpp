// Brute force for Lucky Tickets: DP over the digits of one half, cnt[s] = number of n/2-digit strings with sum s,
// O(n/2 * 9 n/2 * k); the answer is the sum of cnt[s]^2.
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
    int n, k;
    cin >> n >> k;
    vector<int> digits(k);
    for (int& x : digits) cin >> x;
    int half = n / 2;
    vector<long long> cnt(9 * half + 1, 0);
    cnt[0] = 1;
    for (int pos = 0; pos < half; ++pos) {
        vector<long long> next(cnt.size(), 0);
        for (int s = 0; s <= 9 * pos; ++s)
            if (cnt[s])
                for (int d : digits) next[s + d] = (next[s + d] + cnt[s]) % MOD;
        cnt = next;
    }
    long long ans = 0;
    for (long long v : cnt) ans = (ans + v * v) % MOD;
    cout << ans << '\n';
    (void)pw;
}
