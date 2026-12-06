// Brute force for CSES 3221 Sliding Window Minimum: build the whole array, then take the minimum of
// every window by a loop. O(n * k), but obviously correct, so we trust it on small tests.
#include <iostream>
#include <vector>

using namespace std;

int main() {
    int n, k;
    long long x, a, b, c;
    cin >> n >> k >> x >> a >> b >> c;
    vector<long long> v(n);
    v[0] = x;
    for (int i = 1; i < n; ++i) v[i] = (a * v[i - 1] + b) % c;
    long long answer = 0;
    for (int l = 0; l + k <= n; ++l) {
        long long mn = v[l];
        for (int i = l; i < l + k; ++i) mn = min(mn, v[i]);
        answer ^= mn;
    }
    cout << answer << '\n';
    return 0;
}
