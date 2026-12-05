// Problem: Salary Queries
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1144
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/balanced-bsts/salaryqueries/
// Topic: AVL ordered multiset (templates/data-structures/avl-ordered-multiset.cpp, unchanged; no pair keys)
// Idea: equal salaries share one node with a count. A change is erase_one(old) then insert(new);
//       a question is count_less(b + 1) - count_less(a).
// Complexity: O(log n) worst case per operation, O(n) memory.

#include <algorithm>
#include <iostream>
#include <string>
#include <vector>

using namespace std;


struct AVLMultiset {
    vector<int> lc, rc, ht, sz, cnt;
    vector<long long> key;
    int root = 0;

    explicit AVLMultiset(int capacity = 0) {
        for (auto *v : {&lc, &rc, &ht, &sz, &cnt}) v->reserve(capacity + 1), v->assign(1, 0);
        key.reserve(capacity + 1), key.assign(1, 0);
    }

    int make(long long x) {
        lc.push_back(0), rc.push_back(0), ht.push_back(1), sz.push_back(1), cnt.push_back(1), key.push_back(x);
        return (int)key.size() - 1;
    }

    void pull(int v) {
        ht[v] = 1 + max(ht[lc[v]], ht[rc[v]]);
        sz[v] = cnt[v] + sz[lc[v]] + sz[rc[v]];
    }

    int balance(int v) { return ht[lc[v]] - ht[rc[v]]; }

    int rotate_right(int v) {  // the left child x becomes the root of this subtree
        int x = lc[v];
        lc[v] = rc[x], rc[x] = v;
        pull(v), pull(x);
        return x;
    }

    int rotate_left(int v) {  // the right child x becomes the root of this subtree
        int x = rc[v];
        rc[v] = lc[x], lc[x] = v;
        pull(v), pull(x);
        return x;
    }

    // Both children are AVL trees whose heights differ by at most 2; returns an AVL tree of the same keys.
    int rebalance(int v) {
        pull(v);
        if (balance(v) > 1) {                                      // left side two levels taller
            if (balance(lc[v]) < 0) lc[v] = rotate_left(lc[v]);    // LR: first turn it into LL
            return rotate_right(v);                                // LL
        }
        if (balance(v) < -1) {                                     // right side two levels taller
            if (balance(rc[v]) > 0) rc[v] = rotate_right(rc[v]);   // RL: first turn it into RR
            return rotate_left(v);                                 // RR
        }
        return v;
    }

    int insert(int v, long long x) {
        if (!v) return make(x);
        if (x == key[v]) {
            ++cnt[v], pull(v);
            return v;
        }
        if (x < key[v]) lc[v] = insert(lc[v], x);
        else rc[v] = insert(rc[v], x);
        return rebalance(v);
    }

    // Removes the smallest node of v's subtree; m receives it.
    int detach_min(int v, int &m) {
        if (!lc[v]) {
            m = v;
            return rc[v];
        }
        lc[v] = detach_min(lc[v], m);
        return rebalance(v);
    }

    int erase(int v, long long x, bool &found) {
        if (!v) return 0;
        if (x < key[v]) lc[v] = erase(lc[v], x, found);
        else if (x > key[v]) rc[v] = erase(rc[v], x, found);
        else {
            found = true;
            if (cnt[v] > 1) {
                --cnt[v], pull(v);
                return v;
            }
            if (!lc[v] || !rc[v]) return lc[v] ? lc[v] : rc[v];
            int m;
            rc[v] = detach_min(rc[v], m);  // the successor takes v's place
            lc[m] = lc[v], rc[m] = rc[v];
            v = m;
        }
        return rebalance(v);
    }

    void insert(long long x) { root = insert(root, x); }

    bool erase_one(long long x) {
        bool found = false;
        root = erase(root, x, found);
        return found;
    }

    int size() const { return sz[root]; }
    int height() const { return ht[root]; }

    int count_less(long long x) const {  // number of stored keys < x (with multiplicity)
        int v = root, res = 0;
        while (v) {
            if (x <= key[v]) v = lc[v];
            else res += sz[lc[v]] + cnt[v], v = rc[v];
        }
        return res;
    }

    long long kth(int k) const {  // 1 <= k <= size()
        int v = root;
        while (true) {
            if (k <= sz[lc[v]]) v = lc[v];
            else if (k <= sz[lc[v]] + cnt[v]) return key[v];
            else k -= sz[lc[v]] + cnt[v], v = rc[v];
        }
    }

    bool predecessor(long long x, long long &out) const {
        bool ok = false;
        for (int v = root; v;) {
            if (key[v] < x) out = key[v], ok = true, v = rc[v];
            else v = lc[v];
        }
        return ok;
    }

    bool successor(long long x, long long &out) const {
        bool ok = false;
        for (int v = root; v;) {
            if (key[v] > x) out = key[v], ok = true, v = lc[v];
            else v = rc[v];
        }
        return ok;
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, q;
    cin >> n >> q;
    vector<long long> salary(n + 1);
    AVLMultiset s(n + q);
    for (int i = 1; i <= n; ++i) {
        cin >> salary[i];
        s.insert(salary[i]);
    }
    string out;
    while (q--) {
        char type;
        long long a, b;
        cin >> type >> a >> b;
        if (type == '!') {
            s.erase_one(salary[a]);   // employee a leaves the old salary
            salary[a] = b;
            s.insert(salary[a]);
        } else {
            out += to_string(s.count_less(b + 1) - s.count_less(a));
            out += '\n';
        }
    }
    cout << out;
    return 0;
}
