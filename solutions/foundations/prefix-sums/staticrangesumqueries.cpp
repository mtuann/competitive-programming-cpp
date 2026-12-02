// CSES 1646 Static Range Sum Queries: n numbers, q queries "sum of x[a..b]" (1-based, inclusive).
// Idea: pref[i] = x_1 + ... + x_i with pref[0] = 0 (the template's convention, read directly from the 1-based
//       input), so the answer is pref[b] - pref[a - 1].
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
    for (int i = 1; i <= n; ++i) {
        long long value;
        cin >> value;
        pref[i] = pref[i - 1] + value;
    }

    while (q--) {
        int l, r;
        cin >> l >> r;
        cout << pref[r] - pref[l - 1] << '\n';
    }

    return 0;
}
