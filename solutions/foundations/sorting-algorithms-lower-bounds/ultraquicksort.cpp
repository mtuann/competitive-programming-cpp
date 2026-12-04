// Problem: Ultra-QuickSort (Kattis ultraquicksort)
// Judge: Kattis
// Source URL: https://open.kattis.com/problems/ultraquicksort
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/foundations/sorting-algorithms-lower-bounds/ultraquicksort/
// Convention: 0-based vector a[0..n), half-open ranges [lo, hi) in the merge sort.
// Idea: each swap of two adjacent out-of-order values removes exactly one inversion, so the minimum
//       number of adjacent swaps is the number of inversions; merge sort counts them in O(n log n).

#include <iostream>
#include <vector>

using namespace std;

long long merge_count(vector<int> &a, vector<int> &tmp, int lo, int hi) {
    if (hi - lo <= 1) return 0;
    int mid = lo + (hi - lo) / 2;
    long long inv = merge_count(a, tmp, lo, mid) + merge_count(a, tmp, mid, hi);
    int i = lo, j = mid, k = lo;
    while (i < mid && j < hi) {
        if (a[j] < a[i]) {
            inv += mid - i;                // a[j] jumps over every value left in a[i..mid)
            tmp[k++] = a[j++];
        } else {
            tmp[k++] = a[i++];
        }
    }
    while (i < mid) tmp[k++] = a[i++];
    while (j < hi) tmp[k++] = a[j++];
    for (k = lo; k < hi; ++k) a[k] = tmp[k];
    return inv;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    while (cin >> n && n > 0) {            // one case on Kattis; the POJ original ends with 0
        vector<int> a(n), tmp(n);
        for (auto &x : a) cin >> x;
        cout << merge_count(a, tmp, 0, n) << '\n';  // up to n(n-1)/2 = 1.25e11: long long
    }
    return 0;
}
