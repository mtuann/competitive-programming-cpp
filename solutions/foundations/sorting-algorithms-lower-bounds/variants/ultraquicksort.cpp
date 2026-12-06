// Problem: Ultra-QuickSort (Kattis ultraquicksort), Fenwick tree version
// Judge: Kattis
// Source URL: https://open.kattis.com/problems/ultraquicksort
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/foundations/sorting-algorithms-lower-bounds/ultraquicksort/
// Convention: values compressed to ranks 1..n (they are distinct); Fenwick tree bit[1..n] is 1-based.
// Idea: the answer is the number of inversions. Scan left to right; before inserting a[i], the values
//       already seen that are greater than a[i] are i - (number of seen ranks <= rank(a[i])).
//       Each of them forms one inversion with a[i]. O(n log n), no recursion.

#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    while (cin >> n && n > 0) {            // one case on Kattis; the POJ original ends with 0
        vector<int> a(n);
        for (auto &x : a) cin >> x;
        vector<int> sorted_vals(a);
        sort(sorted_vals.begin(), sorted_vals.end());
        vector<int> bit(n + 1, 0);
        long long inv = 0;                 // up to n(n-1)/2 = 1.25e11: long long
        for (int i = 0; i < n; ++i) {
            int r = int(lower_bound(sorted_vals.begin(), sorted_vals.end(), a[i]) - sorted_vals.begin()) + 1;
            int seen_le = 0;               // seen values with rank <= r
            for (int k = r; k > 0; k -= k & -k) seen_le += bit[k];
            inv += i - seen_le;            // seen values greater than a[i]
            for (int k = r; k <= n; k += k & -k) ++bit[k];
        }
        cout << inv << '\n';
    }
    return 0;
}
