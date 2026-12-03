// Template: merge-sort tree (count of values <= k in a[l..r], static array)
// Signal: a static array and online questions "how many values in a[l..r] are <= k (or in [lo, hi])",
//   i.e. rectangle counts where one axis is the position and the other is the value.
// Assumes: 1-based a[1..n] (a[0] unused), recursive tree, node 1 over [1, n], children 2v and 2v + 1, split
//   tm = (tl + tr) / 2, inclusive query [l, r]; t[v] = the values of a[tl..tr], sorted.
// Exposes: MergeSortTree(a) builds; count_le(l, r, k) = #{ i in [l, r] : a[i] <= k }.
// Complexity: O(n log n) build and memory (each value is stored once per level), O(log^2 n) per question.
// Main trap: 4n vectors but n * (ceil(log2 n) + 1) stored values: count the memory before choosing it.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/2d-range-queries/

#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

struct MergeSortTree {
    int n;
    vector<vector<int>> t;

    explicit MergeSortTree(const vector<int> &a) : n((int)a.size() - 1), t(4 * max(n, 1)) { build(1, 1, n, a); }

    int count_le(int l, int r, int k) const { return query(1, 1, n, l, r, k); }

private:
    void build(int v, int tl, int tr, const vector<int> &a) {
        if (tl == tr) {
            t[v] = {a[tl]};
            return;
        }
        int tm = (tl + tr) / 2;
        build(2 * v, tl, tm, a);
        build(2 * v + 1, tm + 1, tr, a);
        merge(t[2 * v].begin(), t[2 * v].end(), t[2 * v + 1].begin(), t[2 * v + 1].end(), back_inserter(t[v]));
    }

    int query(int v, int tl, int tr, int l, int r, int k) const {
        if (r < tl || tr < l) return 0;
        if (l <= tl && tr <= r) return upper_bound(t[v].begin(), t[v].end(), k) - t[v].begin();
        int tm = (tl + tr) / 2;
        return query(2 * v, tl, tm, l, r, k) + query(2 * v + 1, tm + 1, tr, l, r, k);
    }
};

int main() {
    vector<int> a = {0, 5, 1, 4, 2, 8, 3, 7, 6};  // a[1..8]
    MergeSortTree mst(a);
    cout << mst.count_le(2, 7, 4) << '\n';  // a[2..7] = 1 4 2 8 3 7: values <= 4 are 1, 4, 2, 3 -> 4
    return 0;
}
