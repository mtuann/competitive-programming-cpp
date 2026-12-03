// Brute force for Subset Convolution: the definition, every pair (i, j) with i & j = 0, O(4^N).
#include <cstdint>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    const uint64_t MOD = 998244353;
    int N;
    cin >> N;
    const int n = 1 << N;
    vector<uint64_t> a(n), b(n), c(n, 0);
    for (auto& x : a) cin >> x;
    for (auto& x : b) cin >> x;
    for (int i = 0; i < n; ++i)
        for (int j = 0; j < n; ++j) if ((i & j) == 0) c[i | j] = (c[i | j] + a[i] * b[j]) % MOD;
    for (int i = 0; i < n; ++i) cout << c[i] << (i + 1 == n ? '\n' : ' ');
    return 0;
}
