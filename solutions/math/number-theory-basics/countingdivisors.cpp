// Problem: Counting Divisors
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1713
// Topic: smallest-prime-factor sieve, divisor-count formula
// Idea: build spf[] once up to 1e6. Each query peels x by spf[x], one prime at a time,
// and multiplies (exponent + 1) over the distinct primes: tau(x) = (e1 + 1)...(ek + 1).
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/number-theory-basics/countingdivisors/

#include <iostream>
#include <vector>

using namespace std;

static constexpr int MAX_X = 1'000'000;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    vector<int> spf(MAX_X + 1, 0);
    for (int i = 2; i <= MAX_X; ++i) {
        if (spf[i] != 0) continue;
        spf[i] = i;
        for (long long j = 1LL * i * i; j <= MAX_X; j += i) {
            if (spf[j] == 0) spf[j] = i;
        }
    }

    int n;
    cin >> n;
    while (n--) {
        int x;
        cin >> x;
        int divisors = 1;
        while (x > 1) {
            int p = spf[x], e = 0;
            while (x % p == 0) {
                x /= p;
                ++e;
            }
            divisors *= e + 1;
        }
        cout << divisors << '\n';
    }
    return 0;
}
