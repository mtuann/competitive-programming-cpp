// Template: implicit treap (a sequence with split / merge by position, lazy reverse, range sum)
// Signal: one sequence is cut, pasted, inserted into, erased from or reversed by position, and positions shift after
//         every edit; "move a[l..r] to the end", "reverse a[l..r]", "insert at position p".
// Assumes: positions are 1-based and ranges inclusive [l, r] in the public API; split(t, k) cuts off the FIRST k elements
//          (so [l, r] is split(t, l - 1) then split(rest, r - l + 1)); node 0 is the empty tree (size 0, sum 0);
//          priorities are random and fixed when a node is created; the larger priority is the parent (max-heap).
// Exposes: ImplicitTreap(capacity), push_back(v), insert(pos, v) (v becomes position pos), erase(pos), reverse(l, r),
//          cut_paste_to_end(l, r), range_sum(l, r), get(pos), to_vector(); split / merge for your own operations.
// Complexity: expected O(log n) per operation (expected depth < 2 ln n), O(n) to read the sequence; 33 bytes per node.
// Main trap: reading a node's children (or its left size) before push() has applied its reverse tag.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/treap-implicit/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/treap-implicit/cutandpaste/

#include <cstdint>
#include <iostream>
#include <random>
#include <string>
#include <vector>

using namespace std;

struct ImplicitTreap {
    vector<int> lc, rc, sz;
    vector<uint32_t> pr;
    vector<long long> val, sum;
    vector<char> rev;  // rev[v]: the children of v (and everything below) must still be swapped
    int root = 0;
    mt19937 rng{20261203};

    explicit ImplicitTreap(int capacity = 0) {
        for (auto *v : {&lc, &rc, &sz}) v->reserve(capacity + 1), v->assign(1, 0);
        pr.assign(1, 0), val.assign(1, 0), sum.assign(1, 0), rev.assign(1, 0);
    }

    int make(long long v) {
        lc.push_back(0), rc.push_back(0), sz.push_back(1), pr.push_back(rng());
        val.push_back(v), sum.push_back(v), rev.push_back(0);
        return (int)sz.size() - 1;
    }

    void push(int v) {
        if (v && rev[v]) {
            swap(lc[v], rc[v]);
            if (lc[v]) rev[lc[v]] ^= 1;
            if (rc[v]) rev[rc[v]] ^= 1;
            rev[v] = 0;
        }
    }

    void pull(int v) {
        sz[v] = 1 + sz[lc[v]] + sz[rc[v]];
        sum[v] = val[v] + sum[lc[v]] + sum[rc[v]];
    }

    // a = the first k elements of t, b = the rest.
    void split(int t, int k, int &a, int &b) {
        if (!t) {
            a = b = 0;
            return;
        }
        push(t);
        if (sz[lc[t]] >= k) {  // the cut is inside the left subtree: t and its right subtree go to b
            split(lc[t], k, a, lc[t]);
            b = t;
        } else {               // t and its left subtree go to a
            split(rc[t], k - sz[lc[t]] - 1, rc[t], b);
            a = t;
        }
        pull(t);
    }

    // Every element of a comes before every element of b.
    int merge(int a, int b) {
        if (!a || !b) return a ? a : b;
        if (pr[a] > pr[b]) {
            push(a);
            rc[a] = merge(rc[a], b);
            pull(a);
            return a;
        }
        push(b);
        lc[b] = merge(a, lc[b]);
        pull(b);
        return b;
    }

    void push_back(long long v) { root = merge(root, make(v)); }

    void insert(int pos, long long v) {
        int a, b;
        split(root, pos - 1, a, b);
        root = merge(merge(a, make(v)), b);
    }

    void erase(int pos) {
        int a, b, c;
        split(root, pos - 1, a, b);
        split(b, 1, b, c);
        root = merge(a, c);
    }

    void reverse(int l, int r) {
        int a, b, c;
        split(root, l - 1, a, b);
        split(b, r - l + 1, b, c);
        rev[b] ^= 1;
        root = merge(merge(a, b), c);
    }

    void cut_paste_to_end(int l, int r) {
        int a, b, c;
        split(root, l - 1, a, b);
        split(b, r - l + 1, b, c);
        root = merge(merge(a, c), b);
    }

    long long range_sum(int l, int r) {
        int a, b, c;
        split(root, l - 1, a, b);
        split(b, r - l + 1, b, c);
        long long s = sum[b];
        root = merge(merge(a, b), c);
        return s;
    }

    long long get(int pos) {
        int t = root;
        while (true) {
            push(t);
            if (pos <= sz[lc[t]]) t = lc[t];
            else if (pos == sz[lc[t]] + 1) return val[t];
            else pos -= sz[lc[t]] + 1, t = rc[t];
        }
    }

    // In-order walk without recursion (the depth is small in expectation, but the walk is cheap to make safe).
    vector<long long> to_vector() {
        vector<long long> out;
        vector<int> st;
        int t = root;
        while (t || !st.empty()) {
            while (t) push(t), st.push_back(t), t = lc[t];
            t = st.back(), st.pop_back();
            out.push_back(val[t]);
            t = rc[t];
        }
        return out;
    }
};

int main() {
    string s = "AYBABTU";
    ImplicitTreap t((int)s.size() + 1);
    for (char c : s) t.push_back(c);
    t.cut_paste_to_end(3, 5);
    t.cut_paste_to_end(3, 5);
    for (long long c : t.to_vector()) cout << char(c);
    cout << '\n';  // AYABTUB (the CSES 2072 sample)
    t.reverse(2, 6);
    t.insert(1, 'X');
    t.erase(8);
    for (long long c : t.to_vector()) cout << char(c);
    cout << ' ' << t.range_sum(2, 3) << '\n';  // XAUTBAY 150 ('A' + 'U' = 65 + 85)
    return 0;
}
