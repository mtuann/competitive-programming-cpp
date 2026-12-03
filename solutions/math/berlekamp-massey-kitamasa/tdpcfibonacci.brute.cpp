// Brute force for TDPC T - Fibonacci: the definition, with a sliding window sum, O(N).
// Fine for the small and edge tests (N <= 10^6).
#include <iostream>
#include <vector>
using namespace std;

int main() {
    const long long MOD = 1000000007;
    long long K, N;
    cin >> K >> N;
    vector<long long> a(N + 1, 0);  // a[1..N], 1-based as in the statement
    long long window = 0;           // a[i-1] + ... + a[i-K]
    for (long long i = 1; i <= N; ++i) {
        a[i] = i <= K ? 1 : window;
        window = (window + a[i]) % MOD;
        if (i - K >= 1) window = (window - a[i - K] + MOD) % MOD;
    }
    cout << a[N] << '\n';
    return 0;
}
