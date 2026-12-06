// Problem: Books (Codeforces 279B), prefix sums + binary search version
// Judge: Codeforces
// Source URL: https://codeforces.com/problemset/problem/279/B
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/foundations/two-pointers/books/
// Convention: P[0] = 0, P[i] = a[0] + ... + a[i-1]; the books l..r-1 (0-based) take P[r] - P[l] minutes.
// Idea: all a[i] >= 0, so P is non-decreasing. For each start l, the last end r with P[r] <= P[l] + t
//       is upper_bound(P, P[l] + t) - 1; the window l..r-1 has r - l books. Take the maximum.
// Complexity: O(n log n) time (one binary search per start), O(n) memory.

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
    vector<long long> P(n + 1, 0);
    for (int i = 0; i < n; ++i) {
        long long x;
        cin >> x;
        P[i + 1] = P[i] + x;
    }

    int best = 0;
    for (int l = 0; l < n; ++l) {
        int r = int(upper_bound(P.begin(), P.end(), P[l] + t) - P.begin()) - 1;  // r >= l always
        best = max(best, r - l);
    }
    cout << best << '\n';
    return 0;
}
