// Brute force for Codeforces 622F The Sum of the k-th Powers: add i^k mod 1e9+7 for i = 1..n
// directly (O(n log k)); fine for the small and edge inputs (n <= 2e4). No polynomial, no inverse.
#include <iostream>
using namespace std;

int main() {
    const long long MOD = 1'000'000'007;
    long long n, k;
    cin >> n >> k;
    long long s = 0;
    for (long long i = 1; i <= n; ++i) {
        long long r = 1, b = i % MOD, e = k;
        for (; e > 0; e >>= 1, b = b * b % MOD)
            if (e & 1) r = r * b % MOD;
        s = (s + r) % MOD;
    }
    cout << s << '\n';
}
