// Problem: Salary Queries
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1144
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/balanced-bsts/salaryqueries/
// Template: templates/data-structures/dynamic-segment-tree.cpp as is (point add, range sum), over the salary range [1, 1e9].
// Convention: positions are salaries in [1, 1e9], inclusive; the tree counts employees per salary; "? a b" is query(a, b) as read.
// Idea: online, without reading the queries first: cnt[s] = employees with salary s; a change is add(old, -1), add(new, +1).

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

// Nodes on the union of `adds` root-to-leaf paths: level d of the tree holds at most min(2^d, adds) of them.
int node_bound(long long adds, long long range) {
    int h = 0;
    while ((1LL << h) < range) ++h;  // h = ceil(log2(range)) = 30 for 1e9
    long long s = 0;
    for (int d = 0; d <= h; ++d) s += min(1LL << d, adds);
    return (int)s;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, q;
    cin >> n >> q;
    const long long MAXV = 1000000000;
    DynSegTree st(1, MAXV, node_bound(n + q, MAXV));
    vector<long long> p(n + 1);
    for (int i = 1; i <= n; ++i) {
        cin >> p[i];
        st.add(p[i], 1);
    }
    while (q--) {
        char type;
        long long a, b;
        cin >> type >> a >> b;
        if (type == '!') {
            st.add(p[a], -1);  // employee a leaves the old salary (no new node: the path exists)
            p[a] = b;
            st.add(p[a], 1);
        } else {
            cout << st.query(a, b) << '\n';
        }
    }
    return 0;
}
