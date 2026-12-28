// Template: two pointers / variable-size sliding window
// Signal: the right end r scans forward; the left end l only moves forward to repair the window.
// Assumes: 0-based a[0..n-1], inclusive window a[l..r]; every a[i] >= 0 and limit >= 0 (then extending never
//          lowers the sum, shrinking never raises it, and the empty window a[r+1..r] is valid, so l never passes r + 1).
// Exposes: longest_subarray_at_most(a, limit) -> length of the longest window with sum <= limit; the loop keeps l, r,
//          current_sum and best.
// Complexity: O(n) time (l and r each move at most n times), O(1) extra memory.
// Main trap: using the same loop when negative values break monotonicity (it can return a wrong answer).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/foundations/patterns/two-pointers/
//   Ladder: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/foundations/two-pointers/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/foundations/two-pointers/books/
// Example task: length of the longest subarray with sum <= limit (0 if no single element fits).
// Input: n limit, then a[0..n-1].   Sample: "7 5 / 4 1 2 1 1 3 1" -> 4 (window a[1..4] = 1 2 1 1).

#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

int longest_subarray_at_most(const vector<long long>& a, long long limit) {
    int n = static_cast<int>(a.size());
    int best = 0;
    long long current_sum = 0;  // sum of the window a[l..r]
    int l = 0;

    for (int r = 0; r < n; ++r) {
        current_sum += a[r];
        while (current_sum > limit) {
            current_sum -= a[l];
            ++l;
        }
        best = max(best, r - l + 1);
    }
    return best;
}

int main() {
    int n;
    long long limit;
    if (!(cin >> n >> limit)) return 0;
    vector<long long> a(n);
    for (auto& x : a) cin >> x;
    cout << longest_subarray_at_most(a, limit) << '\n';
    return 0;
}
