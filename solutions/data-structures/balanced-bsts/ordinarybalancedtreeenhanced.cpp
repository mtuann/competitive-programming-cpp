// Problem: 普通平衡树（数据加强版） (Ordinary Balanced Tree, enhanced version)
// Judge: Luogu P6136
// Source URL: https://www.luogu.com.cn/problem/P6136
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/balanced-bsts/ordinarybalancedtreeenhanced/
// Idea: P3369 with n <= 10^5 initial values, m <= 10^6 operations and forced-online queries: the real operand is
// x' xor last, where last is the answer of the previous operation 3-6 (0 at the start). The multiset is the AVL tree of
// templates/data-structures/avl-ordered-multiset.cpp. Print the xor of all answers of operations 3-6.
// Complexity: O((n + m) log(n + m)) worst case; at most 1.1 * 10^6 nodes of 28 bytes.

#include <algorithm>
#include <cstdio>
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

static char buf[1 << 16];
size_t buf_len = 0, buf_pos = 0;

int read_char() {
    if (buf_pos == buf_len) {
        buf_len = fread(buf, 1, sizeof buf, stdin), buf_pos = 0;
        if (!buf_len) return -1;
    }
    return buf[buf_pos++];
}

long long read_int() {  // the input has up to 2.2 * 10^6 numbers: read them in blocks
    int c = read_char();
    while (c != '-' && (c < '0' || c > '9')) c = read_char();
    bool neg = c == '-';
    if (neg) c = read_char();
    long long x = 0;
    for (; c >= '0' && c <= '9'; c = read_char()) x = x * 10 + (c - '0');
    return neg ? -x : x;
}

int main() {
    int n = (int)read_int(), m = (int)read_int();
    AVLMultiset s(n + m);
    for (int i = 0; i < n; ++i) s.insert(read_int());
    long long last = 0, total = 0;
    while (m--) {
        int opt = (int)read_int();
        long long x = read_int() ^ last;  // decrypt with the previous answer
        if (opt == 1) s.insert(x);
        else if (opt == 2) s.erase_one(x);  // the statement guarantees that x is present
        else {
            if (opt == 3) last = s.count_less(x) + 1;
            else if (opt == 4) last = s.kth((int)x);
            else if (opt == 5) s.predecessor(x, last);  // the answer exists (statement)
            else s.successor(x, last);
            total ^= last;
        }
    }
    printf("%lld\n", total);
    return 0;
}
