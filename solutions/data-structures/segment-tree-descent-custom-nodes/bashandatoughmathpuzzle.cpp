// Problem: Bash and a Tough Math Puzzle
// Judge: Codeforces
// Source URL: https://codeforces.com/problemset/problem/914/D
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/segment-tree-descent-custom-nodes/bashandatoughmathpuzzle/
// Template: templates/data-structures/segment-tree-recursive-sum.cpp with gcd as the merge, plus a counting descent.
// Convention: 1-based a[1..n]; g[v] = gcd of the range of node v.
//             The guess (l, r, x) is almost correct iff at most one a[i], l <= i <= r, is not divisible by x:
//             change that one element to x (or any element, if none is bad).
//             count_bad stops as soon as it has found 2 bad elements.

#include <cstdio>
#include <numeric>
#include <vector>

using namespace std;

struct GcdSegTree {
    int n;
    vector<int> g;

    explicit GcdSegTree(int n) : n(n), g(4 * n, 0) {}

    void build(const vector<int> &a) { build(1, 1, n, a); }
    void update(int pos, int val) { update(1, 1, n, pos, val); }
    // Number of i in [l, r] with a[i] % x != 0, capped: the result is exact if it is 0 or 1, and >= 2 otherwise.
    int count_bad(int l, int r, int x) { return count_bad(1, 1, n, l, r, x); }

private:
    void build(int v, int tl, int tr, const vector<int> &a) {
        if (tl == tr) {
            g[v] = a[tl];
            return;
        }
        int tm = (tl + tr) / 2;
        build(2 * v, tl, tm, a);
        build(2 * v + 1, tm + 1, tr, a);
        g[v] = gcd(g[2 * v], g[2 * v + 1]);
    }

    void update(int v, int tl, int tr, int pos, int val) {
        if (tl == tr) {
            g[v] = val;
            return;
        }
        int tm = (tl + tr) / 2;
        if (pos <= tm) {
            update(2 * v, tl, tm, pos, val);
        } else {
            update(2 * v + 1, tm + 1, tr, pos, val);
        }
        g[v] = gcd(g[2 * v], g[2 * v + 1]);
    }

    int count_bad(int v, int tl, int tr, int l, int r, int x) {
        if (r < tl || tr < l || g[v] % x == 0) {
            return 0;  // outside, or every element of the node is divisible by x
        }
        if (tl == tr) {
            return 1;
        }
        int tm = (tl + tr) / 2;
        int c = count_bad(2 * v, tl, tm, l, r, x);
        if (c >= 2) {
            return c;  // the answer is already NO: skip the right child
        }
        return c + count_bad(2 * v + 1, tm + 1, tr, l, r, x);
    }
};

// Fast input: up to 2.1 * 10^6 numbers.
static char buf[1 << 16];
int buf_len = 0, buf_pos = 0;

int next_char() {
    if (buf_pos == buf_len) {
        buf_len = (int)fread(buf, 1, sizeof(buf), stdin);
        buf_pos = 0;
        if (buf_len <= 0) return -1;
    }
    return buf[buf_pos++];
}

int read_int() {
    int c = next_char();
    while (c != -1 && (c < '0' || c > '9')) c = next_char();
    int x = 0;
    while (c >= '0' && c <= '9') {
        x = x * 10 + (c - '0');
        c = next_char();
    }
    return x;
}

int main() {
    int n = read_int();
    vector<int> a(n + 1);
    for (int i = 1; i <= n; ++i) a[i] = read_int();
    GcdSegTree st(n);
    st.build(a);
    int q = read_int();
    vector<char> out;
    out.reserve(4 * (size_t)q);
    for (int k = 0; k < q; ++k) {
        int type = read_int();
        if (type == 1) {
            int l = read_int(), r = read_int(), x = read_int();
            const char *s = st.count_bad(l, r, x) <= 1 ? "YES\n" : "NO\n";
            for (; *s; ++s) out.push_back(*s);
        } else {
            int i = read_int(), y = read_int();
            st.update(i, y);
        }
    }
    fwrite(out.data(), 1, out.size(), stdout);
    return 0;
}
