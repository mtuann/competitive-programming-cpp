// Template: sparse table RMQ
// Signal: static range minimum query.
// Assumes: the operation is minimum, the array is immutable; 1-based a[1..n] (a[0] unused, like Prefix Sums), inclusive query [l, r] with 1 <= l <= r <= n.
// Exposes: SparseTable(a) with a.size() = n + 1, and query(l, r) = min(a[l..r]).
// Complexity: O(n log n) build, O(1) query, O(n log n) memory.
// Main trap: using the same two-block trick for non-idempotent operations like sum.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/sparse-table/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/sparse-table/staticrangeminimumqueries/

#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

struct SparseTable {
    vector<vector<int>> st;
    vector<int> lg;

    explicit SparseTable(const vector<int> &a) {
        int n = static_cast<int>(a.size()) - 1;  // a[1..n]
        lg.assign(n + 1, 0);
        for (int i = 2; i <= n; ++i) {
            lg[i] = lg[i >> 1] + 1;
        }
        int levels = lg[n] + 1;
        st.assign(levels, vector<int>(n + 1));
        st[0] = a;
        for (int k = 1; k < levels; ++k) {
            for (int i = 1; i + (1 << k) - 1 <= n; ++i) {
                st[k][i] = min(st[k - 1][i], st[k - 1][i + (1 << (k - 1))]);
            }
        }
    }

    int query(int l, int r) const {
        int k = lg[r - l + 1];
        return min(st[k][l], st[k][r - (1 << k) + 1]);
    }
};

int main() {
    vector<int> a = {0, 5, 2, 7, 1, 3};  // a[1..5] = 5 2 7 1 3
    SparseTable st(a);
    cout << st.query(2, 4) << '\n';
    return 0;
}
