// CSES 1646 Static Range Sum Queries: n numbers, q queries "sum of x[a..b]" (1-based, inclusive).
// Idea: pref[i] = a[0] + ... + a[i-1] (0-based, pref[0] = 0). Convert each query once, right after reading:
//       1-based [a, b] is the 0-based inclusive [a - 1, b - 1], and a[l..r] = pref[r + 1] - pref[l].
// Complexity: O(n + q) time, O(n) memory. Sums reach 2e5 * 1e9 = 2e14, so use long long.
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/foundations/patterns/prefix-sums/
#include <iostream>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, q;
    cin >> n >> q;

    vector<long long> pref(n + 1, 0);
    for (int i = 0; i < n; ++i) {
        long long value;
        cin >> value;
        pref[i + 1] = pref[i] + value;
    }

    while (q--) {
        int a, b;
        cin >> a >> b;
        int l = a - 1, r = b - 1;  // 1-based [a, b] -> 0-based inclusive [l, r]
        cout << pref[r + 1] - pref[l] << '\n';
    }

    return 0;
}
