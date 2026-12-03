// Problem: P3835 【模板】可持久化平衡树 (Persistent Balanced Tree)
// Judge: Luogu
// Source URL: https://www.luogu.com.cn/problem/P3835
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/persistent-treap/persistentbalancedtree/
// Solution: a persistent treap ordered by KEY (a multiset; equal keys are separate nodes). insert / erase copy the
// split and merge paths; rank, k-th, predecessor and successor only walk down and create no node; a query's version
// is its base version (same root). Merge decides by sizes, as on the topic page (no stored priorities).

#include <cstdio>
#include <random>
#include <utility>
#include <vector>

using namespace std;

struct PersistentMultiset {
    struct Node {
        int left = 0, right = 0;
        int key = 0, size = 0;
    };
    vector<Node> t;
    mt19937_64 rng{20261203};

    explicit PersistentMultiset(size_t reserve_nodes) {
        t.reserve(reserve_nodes + 1);
        t.push_back(Node{});
    }
    int size(int v) const { return t[v].size; }

    int merge(int a, int b) {  // every key of a <= every key of b
        if (!a || !b) return a ? a : b;
        if (rng() % (size(a) + size(b)) < uint64_t(size(a))) {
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

    pair<int, int> split_less(int v, int x) {  // (keys < x, keys >= x)
        if (!v) return {0, 0};
        int c = copy(v);
        if (t[v].key < x) {
            auto [a, b] = split_less(t[v].right, x);
            t[c].right = a;
            pull(c);
            return {c, b};
        }
        auto [a, b] = split_less(t[v].left, x);
        t[c].left = b;
        pull(c);
        return {a, c};
    }

    int insert(int root, int x) {
        auto [a, b] = split_less(root, x);
        t.push_back(Node{0, 0, x, 1});
        return merge(merge(a, int(t.size()) - 1), b);
    }

    int erase_one(int root, int x) {
        if (count_less(root, x) == count_less(root, x + 1)) return root;  // x is absent: the version is unchanged
        auto [a, rest] = split_less(root, x);
        auto [eq, b] = split_less(rest, x + 1);
        eq = merge(t[eq].left, t[eq].right);  // drop one copy of x: the root of the equal part
        return merge(merge(a, eq), b);
    }

    int count_less(int v, long long x) const {
        int c = 0;
        while (v) {
            if (t[v].key < x) c += size(t[v].left) + 1, v = t[v].right;
            else v = t[v].left;
        }
        return c;
    }

    int kth(int v, int k) const {  // 1-based, requires 1 <= k <= size(v)
        while (true) {
            int ls = size(t[v].left);
            if (k <= ls) v = t[v].left;
            else if (k == ls + 1) return t[v].key;
            else k -= ls + 1, v = t[v].right;
        }
    }

    long long predecessor(int v, int x) const {  // largest key < x
        long long best = -2147483647LL;
        while (v) {
            if (t[v].key < x) best = t[v].key, v = t[v].right;
            else v = t[v].left;
        }
        return best;
    }

    long long successor(int v, int x) const {  // smallest key > x
        long long best = 2147483647LL;
        while (v) {
            if (t[v].key > x) best = t[v].key, v = t[v].left;
            else v = t[v].right;
        }
        return best;
    }

private:
    int copy(int v) {
        t.push_back(t[v]);
        return int(t.size()) - 1;
    }
    void pull(int v) { t[v].size = 1 + size(t[v].left) + size(t[v].right); }
};

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    PersistentMultiset s(size_t(n) * 40);  // measured at most 31.5 nodes per operation (16 bytes each)
    vector<int> root(n + 1, 0);
    for (int i = 1; i <= n; ++i) {
        int v, opt, x;
        if (scanf("%d %d %d", &v, &opt, &x) != 3) return 0;
        int r = root[v];
        if (opt == 1) r = s.insert(r, x);
        else if (opt == 2) r = s.erase_one(r, x);
        else if (opt == 3) printf("%d\n", s.count_less(r, x) + 1);
        else if (opt == 4) printf("%d\n", s.kth(r, x));
        else if (opt == 5) printf("%lld\n", s.predecessor(r, x));
        else printf("%lld\n", s.successor(r, x));
        root[i] = r;
    }
    return 0;
}
