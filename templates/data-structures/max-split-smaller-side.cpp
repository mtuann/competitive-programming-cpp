// Template: recursion on the maximum without recursion: every position m owns the subarrays in which a[m] is the
// (leftmost) maximum, and the work at m walks only the SMALLER of its two sides.
// Signal: "count / find subarrays [l, r] whose condition involves max(a[l..r]) AND both endpoints" (p_l + p_r = max,
//         length = max, ...), n up to 2 * 10^5 .. 10^6, where the per-node work is a pairing of l with r.
// Assumes: 1-based a[1..n] (a[0] unused); ties: the LEFTMOST maximum owns the subarray (pop while a[top] < a[i]).
// Exposes: MaxSplit ms(a): ms.lo[m], ms.hi[m] = the maximal range in which a[m] is the leftmost maximum
//          (a[lo..m-1] < a[m] and a[m+1..hi] <= a[m]); every subarray [l, r] has exactly one owner m with
//          lo[m] <= l <= m <= r <= hi[m].
//          ms.for_each_smaller_side(on_left, on_right): for every m, calls on_left(m, l) for each l in [lo[m], m]
//          when that side is not longer than the right one, else on_right(m, r) for each r in [m, hi[m]].
//          Returns the number of calls.
// Complexity: O(n) for the ranges (one stack pass); the walk makes at most n * (floor(log2 n) + 2) calls, because an
//             index visited at m lies in the smaller child subtree of m in the max-Cartesian tree, and that can happen
//             at most log2 n times on its way to the root.
// Main trap: walking always the left side (O(n^2) on a sorted array); popping with <= instead of < (then the
//            rightmost maximum owns the subarray and a range check written for "left side strictly smaller" breaks).
// Demo: Codeforces 1156E Special Segments of Permutation: count [l, r] with p_l + p_r = max(p[l..r]).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/cartesian-tree-rmq/

#include <iostream>
#include <vector>

using namespace std;

struct MaxSplit {
    int n = 0;
    vector<int> lo, hi;  // 1-based

    template <class T>
    explicit MaxSplit(const vector<T>& a) {  // a[1..n], a.size() = n + 1
        n = static_cast<int>(a.size()) - 1;
        lo.assign(n + 1, 0);
        hi.assign(n + 1, n);
        vector<int> st;  // indices with non-increasing values
        for (int i = 1; i <= n; ++i) {
            while (!st.empty() && a[st.back()] < a[i]) {
                hi[st.back()] = i - 1;  // a[i] is the first strictly larger value to its right
                st.pop_back();
            }
            lo[i] = st.empty() ? 1 : st.back() + 1;  // st.back() is the last value >= a[i] to the left
            st.push_back(i);
        }
    }

    template <class OnLeft, class OnRight>
    long long for_each_smaller_side(OnLeft on_left, OnRight on_right) const {
        long long calls = 0;
        for (int m = 1; m <= n; ++m) {
            if (m - lo[m] <= hi[m] - m) {
                for (int l = lo[m]; l <= m; ++l) on_left(m, l);
                calls += m - lo[m] + 1;
            } else {
                for (int r = m; r <= hi[m]; ++r) on_right(m, r);
                calls += hi[m] - m + 1;
            }
        }
        return calls;
    }
};

// Codeforces 1156E: p is a permutation of 1..n in p[1..n].
long long count_special_segments(const vector<int>& p) {
    int n = static_cast<int>(p.size()) - 1;
    vector<int> pos(n + 1);
    for (int i = 1; i <= n; ++i) pos[p[i]] = i;
    MaxSplit ms(p);
    long long ans = 0;
    ms.for_each_smaller_side(
        [&](int m, int l) {  // partner r must satisfy p_r = p_m - p_l and m < r <= hi[m]
            int need = p[m] - p[l];
            if (need >= 1 && need <= n && pos[need] > m && pos[need] <= ms.hi[m]) ++ans;
        },
        [&](int m, int r) {  // partner l must satisfy lo[m] <= l < m
            int need = p[m] - p[r];
            if (need >= 1 && need <= n && pos[need] < m && pos[need] >= ms.lo[m]) ++ans;
        });
    return ans;
}

int main() {
    int n;
    if (!(cin >> n)) return 0;
    vector<int> p(n + 1);
    for (int i = 1; i <= n; ++i) cin >> p[i];
    cout << count_special_segments(p) << '\n';
    // input "5 / 3 4 1 5 2" prints 2 ([1, 3] and [1, 5]); input "3 / 1 3 2" prints 1
    return 0;
}
