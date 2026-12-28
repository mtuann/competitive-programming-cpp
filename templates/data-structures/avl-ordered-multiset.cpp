// Template: AVL tree as an ordered multiset (insert, erase one copy, rank, k-th, predecessor, successor)
// Signal: a dynamic ordered multiset with rank / k-th queries and a worst-case O(log n) bound per operation, without
//         GNU PBDS and without randomness; Luogu P3369 "ordinary balanced tree" is exactly this interface.
// Assumes: keys are long long compared with <; equal keys share one node with a count cnt; ranks are 1-based
//          (kth(1) is the smallest, count_less(x) + 1 is the rank of x); node 0 is the empty tree (height 0, size 0).
// Exposes: AVLMultiset(capacity), insert(x), erase_one(x) (false if x is absent), count_less(x), kth(k),
//          predecessor(x, out) (largest key < x), successor(x, out) (smallest key > x), size(), height().
// Complexity: O(log n) worst case per operation: height <= 1.44 log2(n + 2); 28 bytes per node.
// Main trap: forgetting pull() (height and size) on the lower node first after a rotation, or using a single rotation
//            in the LR / RL case; k is 1-based here (0-based in the treap, PBDS and splay sets).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/balanced-bsts/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/balanced-bsts/ordinarybalancedtree/

#include <algorithm>
#include <iostream>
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
    AVLMultiset s(16);
    for (long long x : {10, 20, 30, 40, 50, 25}) s.insert(x);
    cout << s.key[s.root] << ' ' << s.height() << '\n';  // 30 3 (rotations RR, RR, RL)
    s.insert(25);
    s.erase_one(30);
    long long p = 0, q = 0;
    s.predecessor(30, p), s.successor(30, q);
    cout << s.count_less(30) + 1 << ' ' << s.kth(3) << ' ' << p << ' ' << q << '\n';  // 5 25 25 40
    return 0;
}
