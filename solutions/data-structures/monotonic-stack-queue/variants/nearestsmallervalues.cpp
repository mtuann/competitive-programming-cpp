// Problem: Nearest Smaller Values
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1645
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/monotonic-stack-queue/nearestsmallervalues/
// Idea: no explicit stack: follow the answers already computed. Start at p = i - 1; while a[p] >= a[i], jump to
// p = ans[p] (everything between ans[p] and p is >= a[p] >= a[i], so it cannot be the answer). The chain of
// ans[] links IS the monotonic stack, stored inside the answer array.
// Convention: a[1..n], a[0] = 0 is a sentinel smaller than every value (x_i >= 1), so the loop stops at p = 0.
// Complexity: O(n) amortized time (each jump skips a position that no later search visits again), O(n) memory.

#include <iostream>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    cin >> n;
    vector<long long> a(n + 1, 0);  // a[0] = 0 < every x_i
    for (int i = 1; i <= n; ++i) cin >> a[i];

    vector<int> ans(n + 1, 0);
    for (int i = 1; i <= n; ++i) {
        int p = i - 1;
        while (p > 0 && a[p] >= a[i]) p = ans[p];
        ans[i] = p;  // 0 when no smaller value exists
        cout << p << (i == n ? '\n' : ' ');
    }
    return 0;
}
