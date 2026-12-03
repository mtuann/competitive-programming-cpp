// Problem: Counting Coprime Pairs
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/2417
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/mobius-multiplicative/countingcoprimepairs/
// Mobius over divisors (templates/math/mobius-linear-sieve.cpp): answer = sum_d mu(d) * C(cnt[d], 2), where
// cnt[d] = how many x_i are divisible by d. Linear sieve O(MAX), multiples loop O(MAX log MAX), MAX <= 10^6.

#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

vector<int> build_mobius(int n) {
    vector<int> mu(n + 1, 0), lp(n + 1, 0), primes;
    mu[1] = 1;
    for (int i = 2; i <= n; ++i) {
        if (lp[i] == 0) {
            lp[i] = i;
            primes.push_back(i);
            mu[i] = -1;
        }
        for (int p : primes) {
            if (p > lp[i] || 1LL * i * p > n) break;
            lp[i * p] = p;
            mu[i * p] = (p == lp[i]) ? 0 : -mu[i];
        }
    }
    return mu;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    cin >> n;
    vector<int> values(n);
    int max_v = 0;
    for (int& x : values) {
        cin >> x;
        max_v = max(max_v, x);
    }

    vector<int> freq(max_v + 1, 0);
    for (int x : values) ++freq[x];

    vector<int> mu = build_mobius(max_v);

    long long answer = 0;
    for (int d = 1; d <= max_v; ++d) {
        if (mu[d] == 0) continue;  // weight 0: cnt[d] is not needed
        long long cnt = 0;
        for (int multiple = d; multiple <= max_v; multiple += d) cnt += freq[multiple];
        answer += mu[d] * (cnt * (cnt - 1) / 2);
    }

    cout << answer << '\n';
    return 0;
}
