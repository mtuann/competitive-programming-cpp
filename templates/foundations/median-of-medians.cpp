// Template: median of medians (deterministic selection, worst-case linear time)
// Signal: you need the k-th smallest with a guaranteed O(n) bound (no randomness, adversarial input),
//         or a provably good pivot inside another divide-and-conquer algorithm.
// Assumes: 0-based vector a of size n >= 1, 0-based rank k with 0 <= k < n. T has operator<. a is reordered.
// Exposes:
//   median_of_medians(a, k)   returns the k-th smallest; afterwards a[0..k) <= a[k] <= a(k..n)
// Complexity: O(n) time in the worst case (T(n) <= T(n/5) + T(7n/10 + 6) + O(n)), O(log n) recursion depth,
//             no extra arrays (the group medians are moved to the front of the range).
// Main trap: groups of 3 give T(n/3) + T(2n/3) + O(n) = O(n log n); groups of 5 (or 7) are the linear ones.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/foundations/selection-median-finding/
// Invariant: as in quickselect, k lies in [lo, hi) and the values outside are on the correct side.

#include <algorithm>
#include <iostream>
#include <utility>
#include <vector>

using namespace std;

template <class T>
T mom_select(vector<T> &a, int lo, int hi, int k) {  // k-th smallest overall, lo <= k < hi
    while (true) {
        if (hi - lo <= 5) {
            sort(a.begin() + lo, a.begin() + hi);
            return a[k];
        }
        int g = 0;                                   // medians of groups of 5 go to a[lo .. lo + g)
        for (int s = lo; s < hi; s += 5) {
            int e = min(s + 5, hi);
            sort(a.begin() + s, a.begin() + e);      // at most 5 elements
            swap(a[lo + g], a[s + (e - s - 1) / 2]);
            ++g;
        }
        T p = mom_select(a, lo, lo + g, lo + (g - 1) / 2);  // pivot = median of the g medians
        int lt = lo, i = lo, gt = hi;                // three-way partition, as in quickselect
        while (i < gt) {
            if (a[i] < p) swap(a[lt++], a[i++]);
            else if (p < a[i]) swap(a[i], a[--gt]);
            else ++i;
        }
        if (k < lt) hi = lt;
        else if (k >= gt) lo = gt;
        else return a[k];
    }
}

template <class T>
T median_of_medians(vector<T> &a, int k) { return mom_select(a, 0, (int)a.size(), k); }

int main() {
    vector<int> a = {7, 2, 9, 4, 4, 1, 8, 5, 3, 6, 0, 11, 10};
    cout << median_of_medians(a, 6) << '\n';         // 5 (sorted: 0 1 2 3 4 4 5 6 ...)
    return 0;
}
