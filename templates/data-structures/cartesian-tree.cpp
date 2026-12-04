// Template: Cartesian tree (minimum at the root) built in O(n) with a monotonic stack.
// Signal: "for every subarray, its minimum", "the minimum splits the range into two independent halves",
// RMQ as LCA, a heap-ordered tree whose in-order is the array.
// Assumes: 1-based a[1..n] (a[0] unused), 0 means "no node"; ties: the LEFTMOST minimum is the ancestor
// (pop while a[top] > a[i], strictly), so lca(l, r) is the leftmost position of min(a[l..r]).
// Exposes: CartesianTree ct(a): ct.root, ct.par[v], ct.lc[v], ct.rc[v] (0 = none), and the subtree range
// [ct.lo[v], ct.hi[v]] of every node: the maximal range in which a[v] is the (leftmost) minimum.
// Complexity: O(n) time and O(n) memory: every index is pushed once and popped at most once.
// Main trap: popping with >= instead of > changes the tie rule (then the rightmost minimum is the ancestor)
// and the ranges [lo, hi] then double-count or miss subarrays with equal minimums.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/cartesian-tree-rmq/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/cartesian-tree-rmq/cartesiantree/

#include <iostream>
#include <vector>

using namespace std;

struct CartesianTree {
    int n = 0, root = 0;
    vector<int> par, lc, rc, lo, hi;  // 1-based, 0 = none

    template <class T>
    explicit CartesianTree(const vector<T>& a) {  // a[1..n], a.size() = n + 1
        n = static_cast<int>(a.size()) - 1;
        par.assign(n + 1, 0);
        lc.assign(n + 1, 0);
        rc.assign(n + 1, 0);
        lo.assign(n + 1, 0);
        hi.assign(n + 1, 0);
        vector<int> st;  // the right spine, values non-decreasing upward
        for (int i = 1; i <= n; ++i) {
            int last = 0;  // the last node popped becomes the left child of i
            while (!st.empty() && a[st.back()] > a[i]) {
                last = st.back();
                hi[last] = i - 1;  // a[i] is the first smaller value to its right
                st.pop_back();
            }
            lc[i] = last;
            if (last) par[last] = i;
            if (!st.empty()) {
                par[i] = st.back();
                rc[st.back()] = i;
            }
            lo[i] = st.empty() ? 1 : st.back() + 1;
            st.push_back(i);
        }
        for (int v : st) hi[v] = n;  // never popped: nothing smaller to the right
        root = st.empty() ? 0 : st[0];
    }
};

int main() {
    vector<int> a = {0, 5, 2, 7, 1, 3, 6, 4};  // a[1..7]
    CartesianTree ct(a);
    cout << "root " << ct.root << '\n';  // root 4
    for (int v = 1; v <= ct.n; ++v)
        cout << v << ": par " << ct.par[v] << " range [" << ct.lo[v] << ", " << ct.hi[v] << "]\n";
    // 1: par 2 [1, 1]   2: par 4 [1, 3]   3: par 2 [3, 3]   4: par 0 [1, 7]
    // 5: par 4 [5, 7]   6: par 7 [6, 6]   7: par 5 [6, 7]
    return 0;
}
