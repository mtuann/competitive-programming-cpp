// Codeforces 279B Books: the longest run of consecutive books that fits in t minutes,
// i.e. the longest subarray with sum <= t. All a[i] >= 1 (the code also works for a[i] >= 0).
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/foundations/patterns/two-pointers/
// Input: n t, then a[0..n-1].   Output: the maximum number of books.
// Complexity: O(n) time: r moves n times, l moves at most n times in total.
#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    long long t;
    cin >> n >> t;
    vector<long long> a(n);
    for (auto& x : a) cin >> x;

    int l = 0, best = 0;
    long long sum = 0;  // sum of the window a[l..r]
    for (int r = 0; r < n; ++r) {
        sum += a[r];             // extend to the right
        while (sum > t) {        // repair: shrink from the left
            sum -= a[l];
            ++l;
        }
        best = max(best, r - l + 1);  // a[l..r] is the longest valid window ending at r
    }

    cout << best << '\n';
    return 0;
}
