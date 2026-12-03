// Template: dynamic (sparse) segment tree: point add, range sum over a huge index range
// Signal: point updates and range queries on positions up to 1e9 (or -1e9..1e9), online, so the positions cannot be compressed first.
// Assumes: positions are integers in [lo, hi] (the judge's range, inclusive, e.g. [1, 1e9]); recursive, the root covers [lo, hi],
//          node v over [tl, tr] splits at tm = tl + (tr - tl) / 2 into [tl, tm] and [tm + 1, tr]; inclusive query [l, r].
//          Nodes live in a pool (index arrays); node 0 is the null node: no children, sum 0, so a missing subtree reads as all zeros.
// Exposes: DynSegTree(lo, hi, reserve_nodes), add(pos, delta) does a[pos] += delta, query(l, r) = a[l] + ... + a[r] (0 if l > r),
//          nodes() = number of created nodes.
// Complexity: O(log(hi - lo + 1)) per operation; one add creates at most ceil(log2(hi - lo + 1)) + 1 nodes
//          (at most ceil(log2(hi - lo + 1)) after the first); 16 bytes per node; recursion depth ceil(log2(hi - lo + 1)) + 1.
// Main trap: never write L[v] = f(...) through a reference taken before f may grow the pool; store the child index in a local first.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/segment-tree-dynamic-merging/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/balanced-bsts/salaryqueries/

#include <iostream>
#include <vector>

using namespace std;

struct DynSegTree {
    long long lo, hi;
    vector<int> L, R;       // children of each node; 0 = no child (the null node)
    vector<long long> sum;  // sum[v] = a[tl] + ... + a[tr] over the range of node v; sum[0] = 0
    int root = 0;           // 0 = empty tree

    DynSegTree(long long lo, long long hi, int reserve_nodes = 0) : lo(lo), hi(hi), L(1, 0), R(1, 0), sum(1, 0) {
        L.reserve(reserve_nodes + 1);
        R.reserve(reserve_nodes + 1);
        sum.reserve(reserve_nodes + 1);
    }

    int nodes() const { return (int)L.size() - 1; }
    void add(long long pos, long long delta) { root = add(root, lo, hi, pos, delta); }
    long long query(long long l, long long r) const { return query(root, lo, hi, l, r); }

private:
    int new_node() {
        L.push_back(0);
        R.push_back(0);
        sum.push_back(0);
        return (int)L.size() - 1;
    }

    int add(int v, long long tl, long long tr, long long pos, long long delta) {
        if (v == 0) v = new_node();  // create the node on first touch
        if (tl == tr) {
            sum[v] += delta;
            return v;
        }
        long long tm = tl + (tr - tl) / 2;
        if (pos <= tm) {
            int c = add(L[v], tl, tm, pos, delta);
            L[v] = c;
        } else {
            int c = add(R[v], tm + 1, tr, pos, delta);
            R[v] = c;
        }
        sum[v] = sum[L[v]] + sum[R[v]];
        return v;
    }

    long long query(int v, long long tl, long long tr, long long l, long long r) const {
        if (v == 0 || r < tl || tr < l) {
            return 0;  // missing subtree (all zeros) or outside [l, r]
        }
        if (l <= tl && tr <= r) {
            return sum[v];
        }
        long long tm = tl + (tr - tl) / 2;
        return query(L[v], tl, tm, l, r) + query(R[v], tm + 1, tr, l, r);
    }
};

int main() {
    DynSegTree st(1, 1000000000, 64);
    st.add(3, 1);
    st.add(1000000000, 5);
    st.add(11, 2);
    cout << st.query(1, 11) << '\n';           // 1 + 2 = 3
    cout << st.query(4, 1000000000) << '\n';   // 2 + 5 = 7
    cout << st.nodes() << '\n';                // 31 + 29 + 4 = 64 nodes, not 2e9
    return 0;
}
