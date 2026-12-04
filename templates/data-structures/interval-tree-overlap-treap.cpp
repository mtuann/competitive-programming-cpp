// Template: interval tree (augmented BST, balanced as a treap)
// Signal: a live set of intervals that may overlap each other, with online insert / erase and queries
// "which stored interval overlaps [ql, qr)?" or "list every stored interval that overlaps [ql, qr)".
// Assumes: half-open intervals [l, r) with l < r (a closed integer interval [l, r] is [l, r + 1));
// the set holds distinct pairs (l, r); give each copy an id in the key if duplicates are possible.
// Exposes: IntervalTree with insert(l, r), erase(l, r), first_overlap(ql, qr, out), any_overlap(ql, qr),
// for_each_overlap(ql, qr, f), size().
// Complexity: expected O(log n) for insert, erase and first_overlap; O((k + 1) log n) expected to list
// k overlapping intervals.
// Main trap: every node keeps max_r = the largest right end in its subtree; recompute it after every
// rotation, merge and descent, or the search prunes subtrees that still hold overlaps.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/interval-trees/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/interval-trees/conflictingmeetings/

#include <algorithm>
#include <cstdint>
#include <iostream>
#include <limits>
#include <utility>

using namespace std;

struct IntervalTree {
    struct Node {
        long long l, r, max_r;  // the interval [l, r) and the largest r in this subtree
        uint64_t pri;           // treap priority: a parent's is larger than its children's
        Node *left = nullptr, *right = nullptr;
    };
    Node *root = nullptr;
    int count = 0;

    ~IntervalTree() { destroy(root); }
    int size() const { return count; }

    // Inserts [l, r); returns false if it is already in the set.
    bool insert(long long l, long long r) {
        Node *item = new Node{l, r, r, next_priority()};
        if (!insert(root, item)) {
            delete item;
            return false;
        }
        ++count;
        return true;
    }

    // Erases [l, r); returns false if it is not in the set.
    bool erase(long long l, long long r) {
        bool done = erase(root, l, r);
        count -= done;
        return done;
    }

    // The overlapping interval with the smallest (l, r): writes it to out and returns true, or returns false.
    bool first_overlap(long long ql, long long qr, pair<long long, long long> &out) const {
        Node *t = first_overlap(root, ql, qr);
        if (t) out = {t->l, t->r};
        return t != nullptr;
    }

    bool any_overlap(long long ql, long long qr) const { return first_overlap(root, ql, qr) != nullptr; }

    // Calls f(l, r) for every stored interval overlapping [ql, qr), in increasing (l, r).
    template <class F>
    void for_each_overlap(long long ql, long long qr, F f) const { report(root, ql, qr, f); }

private:
    static long long max_r_of(Node *t) { return t ? t->max_r : numeric_limits<long long>::min(); }
    static bool less_key(long long l1, long long r1, long long l2, long long r2) { return l1 < l2 || (l1 == l2 && r1 < r2); }
    static void pull(Node *t) { t->max_r = max({t->r, max_r_of(t->left), max_r_of(t->right)}); }

    static uint64_t next_priority() {  // splitmix64: fixed sequence, so runs are reproducible
        static uint64_t state = 0;
        uint64_t z = (state += 0x9e3779b97f4a7c15ULL);
        z = (z ^ (z >> 30)) * 0xbf58476d1ce4e5b9ULL;
        z = (z ^ (z >> 27)) * 0x94d049bb133111ebULL;
        return z ^ (z >> 31);
    }

    static void rotate_right(Node *&t) {  // the left child becomes the subtree root
        Node *c = t->left;
        t->left = c->right, c->right = t;
        pull(t), pull(c);
        t = c;
    }
    static void rotate_left(Node *&t) {
        Node *c = t->right;
        t->right = c->left, c->left = t;
        pull(t), pull(c);
        t = c;
    }

    static bool insert(Node *&t, Node *item) {
        if (!t) {
            t = item;
            return true;
        }
        if (t->l == item->l && t->r == item->r) return false;
        bool done;
        if (less_key(item->l, item->r, t->l, t->r)) {
            done = insert(t->left, item);
            if (done && t->left->pri > t->pri) rotate_right(t);
        } else {
            done = insert(t->right, item);
            if (done && t->right->pri > t->pri) rotate_left(t);
        }
        pull(t);
        return done;
    }

    static Node *merge(Node *a, Node *b) {  // every key of a is smaller than every key of b
        if (!a || !b) return a ? a : b;
        if (a->pri > b->pri) {
            a->right = merge(a->right, b);
            pull(a);
            return a;
        }
        b->left = merge(a, b->left);
        pull(b);
        return b;
    }

    static bool erase(Node *&t, long long l, long long r) {
        if (!t) return false;
        if (t->l == l && t->r == r) {
            Node *old = t;
            t = merge(t->left, t->right);
            delete old;
            return true;
        }
        bool done = less_key(l, r, t->l, t->r) ? erase(t->left, l, r) : erase(t->right, l, r);
        pull(t);
        return done;
    }

    // One walk down: into the left subtree if anything there ends after ql, else test t, else go right.
    static Node *first_overlap(Node *t, long long ql, long long qr) {
        while (t) {
            if (t->left && t->left->max_r > ql) {
                // The left subtree has an interval ending after ql. If none of it overlaps, that interval
                // starts at or after qr, and so does everything from t on: the answer is in the left or nowhere.
                t = t->left;
                continue;
            }
            if (t->l >= qr) return nullptr;  // t and its right subtree start too late
            if (t->r > ql) return t;         // t->l < qr and t->r > ql: overlap
            t = t->right;                    // the left subtree ends by ql and t does too
        }
        return nullptr;
    }

    template <class F>
    static void report(Node *t, long long ql, long long qr, F &f) {
        if (!t || t->max_r <= ql) return;  // nothing here ends after ql
        report(t->left, ql, qr, f);
        if (t->l >= qr) return;            // t and its right subtree start too late
        if (t->r > ql) f(t->l, t->r);
        report(t->right, ql, qr, f);
    }

    static void destroy(Node *t) {
        if (!t) return;
        destroy(t->left), destroy(t->right);
        delete t;
    }
};

int main() {
    IntervalTree it;
    for (auto [l, r] : {pair<long long, long long>{5, 10}, {1, 3}, {8, 12}, {2, 6}, {15, 20}}) it.insert(l, r);
    pair<long long, long long> hit;
    if (it.first_overlap(6, 9, hit)) cout << hit.first << ' ' << hit.second << '\n';  // 5 10
    cout << it.any_overlap(12, 15) << '\n';                                          // 0: [8, 12) and [15, 20) only touch
    it.for_each_overlap(2, 9, [](long long l, long long r) { cout << '[' << l << ", " << r << ") "; });
    cout << '\n';                                                                     // [1, 3) [2, 6) [5, 10) [8, 12)
    it.erase(5, 10);
    cout << it.first_overlap(6, 9, hit) << ' ' << hit.first << ' ' << hit.second << '\n';  // 1 8 12
    return 0;
}
