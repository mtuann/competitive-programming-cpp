// CSES 1646 Static Range Sum Queries: n numbers, q queries "sum of x[a..b]" (1-based, inclusive).
// Idea: prefix[i] = x_1 + ... + x_i with prefix[0] = 0, so the answer is prefix[b] - prefix[a - 1].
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

    vector<long long> prefix(n + 1, 0);
    for (int i = 1; i <= n; ++i) {
        long long value;
        cin >> value;
        prefix[i] = prefix[i - 1] + value;
    }

    while (q--) {
        int left, right;
        cin >> left >> right;
        cout << prefix[right] - prefix[left - 1] << '\n';
    }

    return 0;
}
