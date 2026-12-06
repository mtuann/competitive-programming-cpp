// Problem: Counting Coprime Pairs
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/2417
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/mobius-multiplicative/countingcoprimepairs/
// Approach (variant): inclusion-exclusion per element. Read the numbers one by one; cnt[d] = how many earlier numbers
// are divisible by the square-free d. The earlier numbers coprime to x are sum over subsets S of the distinct primes
// of x of (-1)^|S| * cnt[prod S]; then x adds 1 to cnt[prod S] for every subset. A number <= 10^6 has at most 7
// distinct primes (2 * 3 * 5 * 7 * 11 * 13 * 17 = 510510), so at most 128 subsets. O(MAX + n * 2^7).

#include <iostream>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    const int MAXV = 1000000;
    vector<int> spf(MAXV + 1, 0);  // smallest prime factor
    for (int i = 2; i <= MAXV; ++i)
        if (spf[i] == 0)
            for (int j = i; j <= MAXV; j += i)
                if (spf[j] == 0) spf[j] = i;

    int n;
    cin >> n;
    vector<int> cnt(MAXV + 1, 0);
    long long answer = 0;
    for (int it = 0; it < n; ++it) {
        int x;
        cin >> x;
        int primes[8], k = 0;
        for (int v = x; v > 1;) {
            int p = spf[v];
            primes[k++] = p;
            while (v % p == 0) v /= p;
        }
        int prod[128], sign[128];  // square-free divisor and (-1)^|S| for every subset S
        prod[0] = 1, sign[0] = 1;
        for (int i = 0; i < k; ++i)
            for (int s = 0; s < (1 << i); ++s) prod[s | 1 << i] = prod[s] * primes[i], sign[s | 1 << i] = -sign[s];
        for (int s = 0; s < (1 << k); ++s) answer += sign[s] * cnt[prod[s]];
        for (int s = 0; s < (1 << k); ++s) ++cnt[prod[s]];
    }
    cout << answer << '\n';
    return 0;
}
