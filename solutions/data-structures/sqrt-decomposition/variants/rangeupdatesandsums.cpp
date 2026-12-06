// Problem: Range Updates and Sums
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1735
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/sqrt-decomposition/rangeupdatesandsums/
// Idea (lazy segment tree): every node keeps the sum of its range and a pending tag (set?, setv, add) meaning
// "first assign setv to every cell if set, then add add". Composition of a new tag onto an old one:
//   new assign v  -> (set, v, 0)            (it wipes everything before it)
//   new add x     -> (old set, old setv, old add + x)
// A node of length len with tag (s, v, d) has sum (s ? v * len : old sum) + d * len.
// Convention: 1-based cells, node 1 over [1, n], inclusive [a, b] as read.
// Complexity: O(n + q log n) time, O(n) memory. Sums reach about 4e16: long long.

#include <iostream>
#include <vector>

using namespace std;

struct LazySeg {
    int n;
    vector<long long> sum, setv, add;
    vector<char> has_set;

    explicit LazySeg(const vector<long long> &a)
        : n((int)a.size() - 1), sum(4 * n), setv(4 * n), add(4 * n), has_set(4 * n, 0) {
        build(1, 1, n, a);
    }
    void range_add(int l, int r, long long x) { update(1, 1, n, l, r, false, x); }
    void range_set(int l, int r, long long x) { update(1, 1, n, l, r, true, x); }
    long long range_sum(int l, int r) { return query(1, 1, n, l, r); }

private:
    void build(int v, int tl, int tr, const vector<long long> &a) {
        if (tl == tr) {
            sum[v] = a[tl];
            return;
        }
        int tm = (tl + tr) / 2;
        build(2 * v, tl, tm, a), build(2 * v + 1, tm + 1, tr, a);
        sum[v] = sum[2 * v] + sum[2 * v + 1];
    }
    // apply "assign x" (is_set) or "add x" to the whole node v of length len
    void apply(int v, long long len, bool is_set, long long x) {
        if (is_set) {
            has_set[v] = 1, setv[v] = x, add[v] = 0;
            sum[v] = x * len;
        } else {
            add[v] += x;
            sum[v] += x * len;
        }
    }
    void push(int v, int tl, int tr) {
        int tm = (tl + tr) / 2;
        for (int c : {2 * v, 2 * v + 1}) {
            long long len = c == 2 * v ? tm - tl + 1 : tr - tm;
            if (has_set[v]) apply(c, len, true, setv[v]);  // the assign first ...
            if (add[v]) apply(c, len, false, add[v]);      // ... then the add on top of it
        }
        has_set[v] = 0, add[v] = 0;
    }
    void update(int v, int tl, int tr, int l, int r, bool is_set, long long x) {
        if (r < tl || tr < l) return;
        if (l <= tl && tr <= r) {
            apply(v, tr - tl + 1, is_set, x);
            return;
        }
        push(v, tl, tr);
        int tm = (tl + tr) / 2;
        update(2 * v, tl, tm, l, r, is_set, x), update(2 * v + 1, tm + 1, tr, l, r, is_set, x);
        sum[v] = sum[2 * v] + sum[2 * v + 1];
    }
    long long query(int v, int tl, int tr, int l, int r) {
        if (r < tl || tr < l) return 0;
        if (l <= tl && tr <= r) return sum[v];
        push(v, tl, tr);
        int tm = (tl + tr) / 2;
        return query(2 * v, tl, tm, l, r) + query(2 * v + 1, tm + 1, tr, l, r);
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, q;
    cin >> n >> q;
    vector<long long> a(n + 1, 0);
    for (int i = 1; i <= n; ++i) cin >> a[i];
    LazySeg st(a);
    while (q--) {
        int type, l, r;
        cin >> type >> l >> r;
        if (type == 3) {
            cout << st.range_sum(l, r) << '\n';
        } else {
            long long x;
            cin >> x;
            if (type == 1) st.range_add(l, r, x);
            else st.range_set(l, r, x);
        }
    }
    return 0;
}
