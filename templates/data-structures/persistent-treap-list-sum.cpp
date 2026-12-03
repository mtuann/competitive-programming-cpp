// Template: persistent implicit treap (list versions: merge, split from the front or the back, sum of a version)
// Signal: many lists (sequences) stay alive at once; new lists are made by concatenating two existing lists or by
//         cutting one existing list into two, and every old list must stay readable ("merge i j", "head i", "tail i").
// Assumes: a version is a root id and node 0 is the empty list (size 0, sum 0); nodes are never changed after they
//          are published, every merge / split writes only fresh copies; split(t, k) cuts off the FIRST k elements and
//          split_back(t, k) the LAST k (counts, no index base); values and sums are taken modulo 1e9+7.
//          No stored priorities: merge puts a's root on top with probability size(a) / (size(a) + size(b)), so a list
//          merged with itself (or with an older copy of itself) stays balanced. Sizes saturate at 2^62 (doubling a
//          list 100 times is legal); split counts must be exact, so cut from the end that is closer.
// Exposes: PersistentTreapList, make(x), merge(a, b), split(t, k), split_back(t, k), size(t), sum(t),
//          to_vector(t) (iterative, for tests), node_count().
// Complexity: expected O(log n) time and new nodes per merge / split, where n is the size of the list(s) involved
//             (a list doubled d times has depth >= d in ANY binary tree; measured about 2 per doubling, about 5 per
//             doubling once sizes saturate); 24 bytes per node, nodes are never freed.
// Main trap: storing a random priority in each node: a copied node keeps its priority, so merge(t, t) compares a node
//            with itself and the depth doubles with every self-merge (131092 after 17 doublings of a 1000-list).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/persistent-treap/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/persistent-treap/persistentlist/

#include <cstdint>
#include <iostream>
#include <random>
#include <utility>
#include <vector>

using namespace std;

struct PersistentTreapList {
    static constexpr int MOD = 1000000007;
    static constexpr uint64_t CAP = uint64_t(1) << 62;  // sizes saturate here

    struct Node {
        int left = 0, right = 0;
        int value = 0, sum = 0;  // modulo MOD
        uint64_t size = 0;
    };

    vector<Node> t;
    mt19937_64 rng{20261203};

    explicit PersistentTreapList(size_t reserve_nodes = 0) {
        t.reserve(reserve_nodes + 1);
        t.push_back(Node{});  // node 0: the empty list
    }

    uint64_t size(int v) const { return t[v].size; }
    int sum(int v) const { return t[v].sum; }
    size_t node_count() const { return t.size() - 1; }

    int make(long long x) {
        int m = int(((x % MOD) + MOD) % MOD);
        t.push_back(Node{0, 0, m, m, 1});
        return int(t.size()) - 1;
    }

    // The concatenation a + b as a new version; a and b stay unchanged.
    int merge(int a, int b) {
        if (!a || !b) return a ? a : b;  // nothing is rewritten: share the root itself
        if (rng() % (size(a) + size(b)) < size(a)) {
            int c = copy(a);
            int r = merge(t[a].right, b);
            t[c].right = r;
            pull(c);
            return c;
        }
        int c = copy(b);
        int l = merge(a, t[b].left);
        t[c].left = l;
        pull(c);
        return c;
    }

    // (first k elements, the rest); requires k <= size(v) and k < CAP.
    pair<int, int> split(int v, uint64_t k) {
        if (!v) return {0, 0};
        int c = copy(v);
        uint64_t ls = size(t[v].left);
        if (k <= ls) {
            auto [a, b] = split(t[v].left, k);
            t[c].left = b;
            pull(c);
            return {a, c};
        }
        auto [a, b] = split(t[v].right, k - ls - 1);
        t[c].right = a;
        pull(c);
        return {c, b};
    }

    // (all but the last k elements, the last k); requires k <= size(v) and k < CAP.
    pair<int, int> split_back(int v, uint64_t k) {
        if (!v) return {0, 0};
        int c = copy(v);
        uint64_t rs = size(t[v].right);
        if (k <= rs) {
            auto [a, b] = split_back(t[v].right, k);
            t[c].right = a;
            pull(c);
            return {c, b};
        }
        auto [a, b] = split_back(t[v].left, k - rs - 1);
        t[c].left = b;
        pull(c);
        return {a, c};
    }

    vector<int> to_vector(int v) const {
        vector<int> out, st;
        while (v || !st.empty()) {
            while (v) st.push_back(v), v = t[v].left;
            v = st.back();
            st.pop_back();
            out.push_back(t[v].value);
            v = t[v].right;
        }
        return out;
    }

private:
    int copy(int v) {
        t.push_back(t[v]);  // by value: push_back may reallocate
        return int(t.size()) - 1;
    }

    void pull(int v) {
        Node& x = t[v];
        uint64_t s = 1 + t[x.left].size + t[x.right].size;
        x.size = s < CAP ? s : CAP;
        x.sum = int((0LL + x.value + t[x.left].sum + t[x.right].sum) % MOD);
    }
};

int main() {
    PersistentTreapList pt;
    int a = pt.make(1), b = pt.make(2), c = pt.make(3);
    int abc = pt.merge(pt.merge(a, b), c);  // 1 2 3
    auto [head, rest] = pt.split(abc, 1);     // 1 | 2 3
    auto [init, last] = pt.split_back(abc, 1);  // 1 2 | 3
    int twice = pt.merge(abc, abc);           // 1 2 3 1 2 3: a list merged with itself
    cout << pt.sum(head) << ' ' << pt.sum(rest) << ' ' << pt.sum(init) << ' ' << pt.sum(last) << ' '
         << pt.sum(twice) << ' ' << pt.size(twice) << '\n';  // 1 5 3 3 12 6
    return 0;
}
