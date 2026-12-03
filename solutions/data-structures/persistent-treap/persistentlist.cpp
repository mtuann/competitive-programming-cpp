// Problem: Persistent List
// Judge: E-olymp
// Source URL: https://eolymp.com/en/problems/2957
// Original: HSE Saint Petersburg, 1st year, spring 2020, homework 12 (persistence), problem 12D
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/persistent-treap/persistentlist/
// Solution: one persistent implicit treap; list i is roots[i]. merge -> merge(roots[i], roots[j]);
// head -> split(roots[i], 1); tail -> split_back(roots[i], 1). Lists may be merged with themselves ("merge 1 1" is in
// the sample), so the merge coin uses sizes, not stored priorities, and sizes saturate (a list can reach 2^100000).

#include <cstdint>
#include <iostream>
#include <random>
#include <string>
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
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    PersistentTreapList pt(size_t(n) + 6000000);  // 144 MB, measured at most 5.2e6 nodes: no regrowth
    vector<int> roots(1, 0);  // lists are numbered from 1
    roots.reserve(size_t(n) + 200005);
    for (int i = 0; i < n; ++i) {
        long long x;
        cin >> x;
        roots.push_back(pt.make(x));
    }
    int m;
    cin >> m;
    string op;
    while (m--) {
        int i, j;
        cin >> op >> i;
        if (op == "merge") {
            cin >> j;
            roots.push_back(pt.merge(roots[i], roots[j]));
            cout << pt.sum(roots.back()) << '\n';
        } else {
            auto [a, b] = op == "head" ? pt.split(roots[i], 1) : pt.split_back(roots[i], 1);
            roots.push_back(a);  // the left part gets the smaller number
            roots.push_back(b);
            cout << pt.sum(a) << '\n' << pt.sum(b) << '\n';
        }
    }
    return 0;
}
