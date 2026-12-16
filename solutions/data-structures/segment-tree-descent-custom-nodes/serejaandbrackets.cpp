// Problem: Sereja and Brackets
// Judge: Codeforces
// Source URL: https://codeforces.com/problemset/problem/380/C
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/segment-tree-descent-custom-nodes/serejaandbrackets/
// Template: templates/data-structures/segment-tree-max-subarray.cpp (custom node, merge left before right).
// Convention: 1-based s[1..n]; a node stores (matched pairs, unmatched '(', unmatched ')') of its range.
//             The answer to (l, r) is 2 * matched of the merge of s[l..r].

#include <algorithm>
#include <cstdio>
#include <cstring>
#include <vector>

using namespace std;

struct Node {
    int matched = 0, open = 0, close = 0;
};

Node merge_nodes(const Node &L, const Node &R) {
    int t = min(L.open, R.close);  // the left's open brackets close with the right's closing ones
    Node res;
    res.matched = L.matched + R.matched + t;
    res.open = L.open - t + R.open;
    res.close = L.close + R.close - t;
    return res;
}

struct BracketSegTree {
    int n;
    vector<Node> t;

    explicit BracketSegTree(int n) : n(n), t(4 * n) {}

    void build(const char *s) { build(1, 1, n, s); }
    Node query(int l, int r) { return query(1, 1, n, l, r); }

private:
    void build(int v, int tl, int tr, const char *s) {
        if (tl == tr) {
            if (s[tl] == '(') t[v].open = 1;
            else t[v].close = 1;
            return;
        }
        int tm = (tl + tr) / 2;
        build(2 * v, tl, tm, s);
        build(2 * v + 1, tm + 1, tr, s);
        t[v] = merge_nodes(t[2 * v], t[2 * v + 1]);
    }

    // Requires [l, r] to intersect [tl, tr]: no identity node is needed.
    Node query(int v, int tl, int tr, int l, int r) {
        if (l <= tl && tr <= r) {
            return t[v];
        }
        int tm = (tl + tr) / 2;
        if (r <= tm) return query(2 * v, tl, tm, l, r);
        if (l > tm) return query(2 * v + 1, tm + 1, tr, l, r);
        return merge_nodes(query(2 * v, tl, tm, l, r), query(2 * v + 1, tm + 1, tr, l, r));
    }
};

static char s[1000002 + 1];

int main() {
    if (scanf("%1000000s", s + 1) != 1) return 0;
    int n = (int)strlen(s + 1);
    BracketSegTree st(n);
    st.build(s);
    int m;
    scanf("%d", &m);
    vector<char> out;
    for (int i = 0; i < m; ++i) {
        int l, r;
        scanf("%d %d", &l, &r);
        char tmp[16];
        int len = snprintf(tmp, sizeof(tmp), "%d\n", 2 * st.query(l, r).matched);
        out.insert(out.end(), tmp, tmp + len);
    }
    fwrite(out.data(), 1, out.size(), stdout);
    return 0;
}
