// Template: quickselect (k-th smallest in expected linear time, in place)
// Signal: one order statistic (the median, the k-th smallest) of an unsorted array, not the whole order.
// Assumes: 0-based vector a of size n >= 1, 0-based rank k with 0 <= k < n (k = 0 is the minimum,
//          k = n / 2 the upper median). T has operator<. a is reordered.
// Exposes:
//   quickselect(a, k)   returns the k-th smallest; afterwards a[k] holds it, a[0..k) <= a[k] <= a(k..n)
//                       (the same post-condition as std::nth_element(a.begin(), a.begin() + k, a.end()))
// Complexity: expected O(n) time (about 3.4n element visits for the median), O(1) extra memory (a loop, no recursion).
// Main trap: a fixed pivot (first / last / middle) or a two-way partition is O(n^2) on crafted or all-equal input.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/foundations/selection-median-finding/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/foundations/selection-median-finding/sticklengths/
// Invariant: the answer's position k lies in [lo, hi), and every a[i] left of lo (right of hi - 1) is <= (>=)
//            every value inside [lo, hi).

#include <chrono>
#include <iostream>
#include <random>
#include <utility>
#include <vector>

using namespace std;

mt19937_64 select_rng(chrono::steady_clock::now().time_since_epoch().count());

template <class T>
T quickselect(vector<T> &a, int k) {
    int lo = 0, hi = (int)a.size();                // the k-th smallest sits in [lo, hi)
    while (hi - lo > 1) {
        T p = a[lo + select_rng() % (hi - lo)];    // random pivot value
        int lt = lo, i = lo, gt = hi;              // [lo, lt) < p, [lt, i) == p, [gt, hi) > p
        while (i < gt) {
            if (a[i] < p) swap(a[lt++], a[i++]);
            else if (p < a[i]) swap(a[i], a[--gt]);
            else ++i;
        }
        if (k < lt) hi = lt;                       // the k-th is among the smaller values
        else if (k >= gt) lo = gt;                 // ... among the larger values
        else return a[k];                          // lt <= k < gt: a[k] == p
    }
    return a[k];
}

int main() {
    vector<int> a = {7, 2, 9, 4, 4, 1, 8, 5, 3, 6};
    int k = 4;                                     // 0-based: the 5th smallest
    cout << quickselect(a, k) << '\n';             // 4
    return 0;
}
