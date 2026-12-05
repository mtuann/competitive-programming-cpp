// Problem: 普通平衡树 (Ordinary Balanced Tree)
// Judge: Luogu P3369
// Source URL: https://www.luogu.com.cn/problem/P3369
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/balanced-bsts/ordinarybalancedtree/
// Idea: a split / merge treap (random priorities, one node per stored element, duplicates allowed).
//   split_less(t, x) cuts t into keys < x and keys >= x; every operation is a few splits and merges.
//   op 3: size of the "< x" part + 1; op 4: walk down by subtree sizes; op 5: largest key of the "< x" part;
//   op 6: smallest key of the "> x" part. An absent x in op 2 is ignored.
// Complexity: O(n log n) expected, O(n) memory.

#include <iostream>
#include <random>
#include <vector>

using namespace std;

struct Treap {
    vector<int> lc{0}, rc{0}, sz{0};
    vector<unsigned> pri{0};
    vector<long long> key{0};
    mt19937 rng{20261205};
    int root = 0;

    int make(long long x) {
        lc.push_back(0), rc.push_back(0), sz.push_back(1), pri.push_back(rng()), key.push_back(x);
        return (int)key.size() - 1;
    }
    void pull(int v) { sz[v] = 1 + sz[lc[v]] + sz[rc[v]]; }

    void split_less(int t, long long x, int& a, int& b) {   // a: keys < x, b: keys >= x
        if (!t) { a = b = 0; return; }
        if (key[t] < x) split_less(rc[t], x, rc[t], b), a = t;
        else split_less(lc[t], x, a, lc[t]), b = t;
        pull(t);
    }
    int merge(int a, int b) {                                // every key of a <= every key of b
        if (!a || !b) return a | b;
        if (pri[a] > pri[b]) { rc[a] = merge(rc[a], b); pull(a); return a; }
        lc[b] = merge(a, lc[b]); pull(b); return b;
    }

    void insert(long long x) {
        int a, b;
        split_less(root, x, a, b);
        root = merge(merge(a, make(x)), b);
    }
    void erase_one(long long x) {
        int a, b, c;
        split_less(root, x, a, b);                           // a < x <= b
        split_less(b, x + 1, b, c);                          // b == x < c
        if (b) b = merge(lc[b], rc[b]);                      // drop one copy: the root of the "== x" part
        root = merge(a, merge(b, c));
    }
    int count_less(long long x) {
        int a, b;
        split_less(root, x, a, b);
        int res = sz[a];
        root = merge(a, b);
        return res;
    }
    long long kth(int k) const {                             // 1-based, 1 <= k <= size
        int v = root;
        while (true) {
            if (k <= sz[lc[v]]) v = lc[v];
            else if (k == sz[lc[v]] + 1) return key[v];
            else k -= sz[lc[v]] + 1, v = rc[v];
        }
    }
    long long predecessor(long long x) {                     // largest key < x (exists by the statement)
        int a, b;
        split_less(root, x, a, b);
        int v = a;
        while (rc[v]) v = rc[v];
        long long res = key[v];
        root = merge(a, b);
        return res;
    }
    long long successor(long long x) {                       // smallest key > x (exists by the statement)
        int a, b;
        split_less(root, x + 1, a, b);
        int v = b;
        while (lc[v]) v = lc[v];
        long long res = key[v];
        root = merge(a, b);
        return res;
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    Treap s;
    while (n--) {
        int opt;
        long long x;
        cin >> opt >> x;
        if (opt == 1) s.insert(x);
        else if (opt == 2) s.erase_one(x);
        else if (opt == 3) cout << s.count_less(x) + 1 << '\n';
        else if (opt == 4) cout << s.kth((int)x) << '\n';
        else if (opt == 5) cout << s.predecessor(x) << '\n';
        else cout << s.successor(x) << '\n';
    }
    return 0;
}
