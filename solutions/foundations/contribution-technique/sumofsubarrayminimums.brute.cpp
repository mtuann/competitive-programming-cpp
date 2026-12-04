// Brute force for LeetCode 907 Sum of Subarray Minimums (stdin: n, then a_1 .. a_n).
// Sums over the structures themselves: every left end l, every right end r >= l, with a running minimum.
// O(n^2) time; the exact sum (at most 4.5e8 * 3e4 = 1.35e13) fits long long, reduced modulo 1e9+7 at the end.
#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> a(n);
    for (auto &x : a) cin >> x;
    long long total = 0;
    for (int l = 0; l < n; ++l) {
        long long mn = a[l];
        for (int r = l; r < n; ++r) {
            mn = min(mn, a[r]);
            total += mn;
        }
    }
    cout << total % 1000000007LL << '\n';
    return 0;
}
