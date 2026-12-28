// Template: merge sort that counts inversions (stable sort + number of pairs i < j with a[i] > a[j])
// Signal: "minimum number of adjacent swaps to sort", "how many pairs are out of order", a stable sort
//         written by hand, or a divide-and-conquer that needs sorted halves.
// Assumes: 0-based vector a (any size, n = 0 allowed); T has operator<. a is sorted in place (stable).
// Exposes:
//   sort_count_inversions(a)   sorts a stably, returns the number of inversions as long long
//                              (up to n(n-1)/2: 1.25e11 at n = 5e5, so never int)
// Complexity: O(n log n) time (at most n * ceil(log2 n) comparisons), O(n) extra memory (one buffer),
//             recursion depth ceil(log2 n).
// Main trap: on a tie take the LEFT element first (!(a[j] < a[i])): equal values are not inversions,
//            and taking the right one first both counts them and breaks stability.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/foundations/sorting-algorithms-lower-bounds/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/foundations/sorting-algorithms-lower-bounds/ultraquicksort/
// Invariant: after merge_count(lo, hi), a[lo, hi) is sorted and the return value is the number of
//            inversions that the original a[lo, hi) contained.

#include <iostream>
#include <vector>

using namespace std;

template <class T>
long long merge_count(vector<T> &a, vector<T> &tmp, int lo, int hi) {
    if (hi - lo <= 1) return 0;                    // [lo, hi) half-open
    int mid = lo + (hi - lo) / 2;
    long long inv = merge_count(a, tmp, lo, mid) + merge_count(a, tmp, mid, hi);
    int i = lo, j = mid, k = lo;
    while (i < mid && j < hi) {
        if (a[j] < a[i]) {                         // a[j] is smaller than all of a[i..mid)
            inv += mid - i;                        // ... so it forms mid - i cross inversions
            tmp[k++] = a[j++];
        } else {
            tmp[k++] = a[i++];                     // tie: the left one first (stable, not counted)
        }
    }
    while (i < mid) tmp[k++] = a[i++];
    while (j < hi) tmp[k++] = a[j++];
    for (k = lo; k < hi; ++k) a[k] = tmp[k];
    return inv;
}

template <class T>
long long sort_count_inversions(vector<T> &a) {
    vector<T> tmp(a.size());                       // one buffer for the whole sort
    return merge_count(a, tmp, 0, (int)a.size());
}

int main() {
    vector<int> a = {5, 2, 8, 4, 7, 1, 3, 6};
    cout << sort_count_inversions(a) << '\n';      // 15
    for (int x : a) cout << x << ' ';              // 1 2 3 4 5 6 7 8
    cout << '\n';
    return 0;
}
