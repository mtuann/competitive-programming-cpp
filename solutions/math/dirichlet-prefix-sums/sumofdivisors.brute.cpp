// Brute force for CSES 1082 (Sum of Divisors): sieve every sigma(k) by adding each divisor d to all
// its multiples, then add them up. O(n log n) time and O(n) memory, so only for n up to about 10^6.
#include <iostream>
#include <vector>

using namespace std;

const long long MOD = 1000000007LL;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    long long n;
    cin >> n;

    vector<long long> sigma(static_cast<size_t>(n) + 1, 0);
    for (long long d = 1; d <= n; ++d) {
        for (long long k = d; k <= n; k += d) {
            sigma[static_cast<size_t>(k)] += d;
        }
    }

    long long answer = 0;
    for (long long k = 1; k <= n; ++k) {
        answer = (answer + sigma[static_cast<size_t>(k)]) % MOD;
    }

    cout << answer << '\n';
    return 0;
}
