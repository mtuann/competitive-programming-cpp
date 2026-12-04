// CSES 1641 Sum of Three Values: find three values at distinct positions whose sum is x and print
// their positions (any valid answer), or IMPOSSIBLE. Limits: 1 <= n <= 5000, 1 <= x, a_i <= 1e9.
// Idea (fix one variable): sort the values with their original positions. Fix the position i of the
// smallest of the three values in sorted order; the other two must lie in a[i+1..n-1] and sum to
// x - a[i]: that is Sum of Two Values on a sorted suffix, solved with two pointers in O(n).
// Complexity: O(n log n) sort + n fixed values * O(n) scan = O(n^2) time, O(n) memory.
// Assumes: 0-based vector after sorting; printed positions are the original 1-based ones.
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/foundations/thinking/fix-one-variable/
#include <algorithm>
#include <iostream>
#include <utility>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    long long x;
    cin >> n >> x;
    vector<pair<long long, int>> a(n);  // (value, original 1-based position)
    for (int i = 0; i < n; ++i) {
        cin >> a[i].first;
        a[i].second = i + 1;
    }
    sort(a.begin(), a.end());

    for (int i = 0; i < n; ++i) {             // the fixed variable: the smallest of the three
        long long need = x - a[i].first;      // what the other two must add up to
        int l = i + 1, r = n - 1;             // the other two lie strictly after i
        while (l < r) {
            long long s = a[l].first + a[r].first;
            if (s == need) {
                cout << a[i].second << ' ' << a[l].second << ' ' << a[r].second << '\n';
                return 0;
            }
            if (s < need) ++l;
            else --r;
        }
    }
    cout << "IMPOSSIBLE\n";
    return 0;
}
