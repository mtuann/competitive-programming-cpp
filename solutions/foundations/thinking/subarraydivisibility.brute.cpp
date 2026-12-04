// Brute force for CSES 1662 Subarray Divisibility: try every subarray a[l..r] and test its sum.
// No prefix sums, no remainders: s % n == 0 is true for negative multiples of n as well.
// O(n^2) time; the sum fits in long long (|s| <= 2e5 * 1e9 = 2e14).
#include <iostream>
#include <vector>

using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> a(n + 1);
    for (int i = 1; i <= n; ++i) cin >> a[i];
    long long answer = 0;
    for (int l = 1; l <= n; ++l) {
        long long s = 0;
        for (int r = l; r <= n; ++r) {
            s += a[r];
            if (s % n == 0) ++answer;
        }
    }
    cout << answer << '\n';
    return 0;
}
