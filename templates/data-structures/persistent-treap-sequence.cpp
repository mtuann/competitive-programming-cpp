// Template: persistent implicit treap with lazy reverse and range sum (insert, erase, reverse, sum on any version)
// Signal: a sequence is edited by position (insert after p, erase p, reverse [l, r]) and every edit is applied to an
//         OLD version, chosen by the input, creating a new version; queries ask a range sum on some version.
// Assumes: a version is a root id, node 0 is the empty sequence; positions are 1-based and ranges inclusive [l, r];
//          split(t, k) cuts off the FIRST k elements; insert_after(t, p, x) puts x after the first p elements
//          (0 <= p <= size); merge decides by sizes (no stored priorities, as in persistent-treap-list-sum.cpp).
//          push(v) COPIES both children before it hands them the tag: the old children belong to other versions.
//          Every node remembers the operation that created it (stamp); copy(v) returns v itself when v was created by
//          the current operation (nobody else can see it yet), which halves the nodes of a reverse. Your own operation
//          starts with begin_op(); a root passed to split / merge is used up until the next begin_op() (Main trap).
// Exposes: PersistentSequence, insert_after(t, p, x), erase(t, pos), reverse(t, l, r), range_sum(t, l, r) (creates no
//          node), size(t), to_vector(t) (iterative); begin_op, make, merge, split for your own operations.
// Complexity: expected O(log n) time and new nodes per operation (each visited node with a tag also copies its two
//             children); measured 46 nodes per operation at n = 2e5; 32 bytes per node, nodes are never freed.
// Main trap: a push that flips the children's tags in place: the children are shared, so older versions are
//            reversed too. Also: split, then merge(a, a) in one operation writes a cycle; call begin_op() before it.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/persistent-treap/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/persistent-treap/persistentliterarybalancedtree/

#include <iostream>
#include <random>
#include <utility>
#include <vector>

using namespace std;

struct PersistentSequence {
    struct Node {
        int left = 0, right = 0;
        int value = 0, size = 0;
        long long sum = 0;
        bool rev = false;  // the children of this node (and everything below) still have to be swapped
        int stamp = -1;    // the operation that created this node
    };

    vector<Node> t;
    mt19937_64 rng{20261203};
    int now = 0;  // number of the current operation

    explicit PersistentSequence(size_t reserve_nodes = 0) {
        t.reserve(reserve_nodes + 1);
        t.push_back(Node{});
    }

    int size(int v) const { return t[v].size; }
    void begin_op() { ++now; }

    int make(int x) {
        t.push_back(Node{0, 0, x, 1, x, false, now});
        return int(t.size()) - 1;
    }

    int merge(int a, int b) {
        if (!a || !b) return a ? a : b;
        if (rng() % (size(a) + size(b)) < uint64_t(size(a))) {
            int c = copy(a);
            push(c);
            int r = merge(t[c].right, b);
            t[c].right = r;
            pull(c);
            return c;
        }
        int c = copy(b);
        push(c);
        int l = merge(a, t[c].left);
        t[c].left = l;
        pull(c);
        return c;
    }

    pair<int, int> split(int v, int k) {  // (first k elements, the rest)
        if (!v) return {0, 0};
        int c = copy(v);
        push(c);
        if (k <= size(t[c].left)) {
            auto [a, b] = split(t[c].left, k);
            t[c].left = b;
            pull(c);
            return {a, c};
        }
        auto [a, b] = split(t[c].right, k - size(t[c].left) - 1);
        t[c].right = a;
        pull(c);
        return {c, b};
    }

    int insert_after(int root, int p, int x) {
        begin_op();
        auto [a, b] = split(root, p);
        return merge(merge(a, make(x)), b);
    }

    int erase(int root, int pos) {
        begin_op();
        auto [a, rest] = split(root, pos - 1);
        auto [mid, b] = split(rest, 1);
        return merge(a, b);
    }

    int reverse(int root, int l, int r) {
        begin_op();
        auto [a, rest] = split(root, l - 1);
        auto [mid, b] = split(rest, r - l + 1);
        if (mid) {
            mid = copy(mid);
            t[mid].rev ^= 1;
        }
        return merge(merge(a, mid), b);
    }

    // Sum of the first k elements, read-only: the tags met on the way decide which child is "left".
    long long prefix_sum(int v, int k) const {
        long long s = 0;
        bool flip = false;
        while (v && k > 0) {
            flip ^= t[v].rev;
            int L = flip ? t[v].right : t[v].left, R = flip ? t[v].left : t[v].right;
            if (k <= size(L)) {
                v = L;
            } else {
                s += t[L].sum + t[v].value;
                k -= size(L) + 1;
                v = R;
            }
        }
        return s;
    }

    long long range_sum(int root, int l, int r) const { return prefix_sum(root, r) - prefix_sum(root, l - 1); }

    vector<int> to_vector(int v) const {
        vector<int> out;
        vector<pair<int, bool>> st;  // node, flips of its strict ancestors
        bool flip = false;
        while (v || !st.empty()) {
            while (v) {
                st.push_back({v, flip});
                bool f = flip ^ t[v].rev;
                v = f ? t[v].right : t[v].left;
                flip = f;
            }
            auto [u, f0] = st.back();
            st.pop_back();
            out.push_back(t[u].value);
            bool f = f0 ^ t[u].rev;
            v = f ? t[u].left : t[u].right;
            flip = f;
        }
        return out;
    }

private:
    int copy(int v) {  // a node this operation may write
        if (t[v].stamp == now) return v;
        t.push_back(t[v]);
        t.back().stamp = now;
        return int(t.size()) - 1;
    }

    void push(int v) {  // v was created by this operation; its children were not
        if (!t[v].rev) return;
        int l = t[v].left, r = t[v].right;
        if (l) l = copy(l), t[l].rev ^= 1;  // copy first: the old child stays as it was
        if (r) r = copy(r), t[r].rev ^= 1;
        t[v].left = r;  // and swap
        t[v].right = l;
        t[v].rev = false;
    }

    void pull(int v) {
        Node& x = t[v];
        x.size = 1 + t[x.left].size + t[x.right].size;
        x.sum = x.value + t[x.left].sum + t[x.right].sum;
    }
};

int main() {
    PersistentSequence ps;
    int v0 = 0;
    int v1 = v0;
    for (int i = 1; i <= 5; ++i) v1 = ps.insert_after(v1, i - 1, i);  // 1 2 3 4 5
    int v2 = ps.reverse(v1, 2, 4);                                     // 1 4 3 2 5
    int v3 = ps.erase(v2, 1);                                          // 4 3 2 5
    for (int x : ps.to_vector(v2)) cout << x << ' ';
    cout << "| " << ps.range_sum(v1, 1, 2) << ' ' << ps.range_sum(v2, 1, 2) << ' ' << ps.range_sum(v3, 1, 2) << '\n';
    // 1 4 3 2 5 | 3 5 7
    return 0;
}
