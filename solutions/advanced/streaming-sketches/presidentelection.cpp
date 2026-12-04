// Problem: 总统选举 (President Election)
// Judge: Luogu
// Source URL: https://www.luogu.com.cn/problem/P3765
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/advanced/streaming-sketches/presidentelection/
// Limits (checked against the saved statement 2026-12-03): 1 <= n, m <= 5*10^5, sum of k_i <= 10^6, votes and
// s_i in 1..n, 1 <= l_i <= r_i <= n; time 1 s to 5 s per test, memory 125 MB.
// Each round: the winner of [l, r] is the candidate with more than half of its votes, else s; output it, then
// k voters switch to the winner. Finally print the candidate with more than n/2 of all votes, or -1.
// Idea: a segment tree of Boyer-Moore summaries (candidate, count) gives the only possible majority of [l, r]
// (the merge pairs off distinct votes); an order-statistics set of positions per candidate counts its real votes
// in [l, r]. O((n + m + sum k) log n) time.

#include <cstdio>
#include <ext/pb_ds/assoc_container.hpp>
#include <ext/pb_ds/tree_policy.hpp>
#include <vector>

using namespace std;
using namespace __gnu_pbds;

using OrderedSet = tree<int, null_type, less<int>, rb_tree_tag, tree_order_statistics_node_update>;

struct Vote {
    int cand = 0, cnt = 0;
};

Vote merge(Vote a, Vote b) {
    if (a.cand == b.cand) return {a.cand, a.cnt + b.cnt};
    if (a.cnt >= b.cnt) return {a.cand, a.cnt - b.cnt};
    return {b.cand, b.cnt - a.cnt};
}

int n, m;
vector<Vote> seg;  // iterative segment tree, leaves at [size, 2 size)
int sz = 1;

void set_leaf(int i, int v) {  // i is 1-based
    int p = sz + i - 1;
    seg[p] = {v, 1};
    for (p /= 2; p; p /= 2) seg[p] = merge(seg[2 * p], seg[2 * p + 1]);
}

Vote query(int l, int r) {  // 1-based, inclusive; merge is commutative for the guarantee, order does not matter
    Vote res;
    for (l += sz - 1, r += sz; l < r; l /= 2, r /= 2) {
        if (l & 1) res = merge(res, seg[l++]);
        if (r & 1) res = merge(res, seg[--r]);
    }
    return res;
}

static char buf[1 << 16];
static int blen = 0, bpos = 0;
int gc() {
    if (bpos == blen) {
        blen = (int)fread(buf, 1, sizeof buf, stdin), bpos = 0;
        if (blen <= 0) return -1;
    }
    return buf[bpos++];
}
int rd() {
    int c = gc(), x = 0;
    while (c < '0' || c > '9') c = gc();
    while (c >= '0' && c <= '9') x = x * 10 + (c - '0'), c = gc();
    return x;
}

int main() {
    n = rd(), m = rd();
    while (sz < n) sz *= 2;
    seg.assign(2 * sz, Vote());
    vector<int> a(n + 1);
    vector<OrderedSet> pos(n + 1);
    for (int i = 1; i <= n; ++i) a[i] = rd(), pos[a[i]].insert(i), seg[sz + i - 1] = {a[i], 1};
    for (int p = sz - 1; p >= 1; --p) seg[p] = merge(seg[2 * p], seg[2 * p + 1]);
    while (m--) {
        int l = rd(), r = rd(), s = rd(), k = rd();
        int c = query(l, r).cand, winner = s;
        if (c >= 1 && c <= n) {
            long long votes = (long long)pos[c].order_of_key(r + 1) - (long long)pos[c].order_of_key(l);
            if (2 * votes > r - l + 1) winner = c;
        }
        printf("%d\n", winner);
        while (k--) {
            int v = rd();
            if (a[v] == winner) continue;
            pos[a[v]].erase(v);
            a[v] = winner;
            pos[winner].insert(v);
            set_leaf(v, winner);
        }
    }
    int c = query(1, n).cand;
    printf("%d\n", c >= 1 && c <= n && 2LL * (long long)pos[c].size() > n ? c : -1);
    return 0;
}
