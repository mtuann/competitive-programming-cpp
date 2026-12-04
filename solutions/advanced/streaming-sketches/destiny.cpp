// Problem: Destiny
// Judge: Codeforces
// Source URL: https://codeforces.com/problemset/problem/840/D
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/advanced/streaming-sketches/destiny/
// Limits (checked against the saved statement 2026-12-03): 1 <= n, q <= 3*10^5, 1 <= a_i <= n, 1 <= l <= r <= n,
// 2 <= k <= 5; time 2.5 s, memory 512 MB. Answer: the smallest x occurring strictly more than (r - l + 1) / k
// times in a[l..r], or -1.
// Idea: a segment tree whose nodes store Misra-Gries summaries with K = 4 counters. A merged summary keeps every
// value with frequency > len / 5 >= len / k (the page's Theorem 3), so the at most 4 counters of the query range
// are the only candidates; count each one exactly with its sorted position list and binary search.
// O((n + q log n) K^2 + q K log n) time, O(n K) memory. Iterative tree and buffered input keep the constant small.

#include <algorithm>
#include <cstdio>
#include <vector>

using namespace std;

const int K = 4;

struct Summary {
    int cnt = 0;  // number of used counters
    int val[K], c[K];
};

Summary merge(const Summary& a, const Summary& b) {
    int v[2 * K], w[2 * K], m = 0;
    for (int i = 0; i < a.cnt; ++i) v[m] = a.val[i], w[m++] = a.c[i];
    for (int i = 0; i < b.cnt; ++i) {
        int j = 0;
        while (j < m && v[j] != b.val[i]) ++j;
        if (j < m) w[j] += b.c[i];
        else v[m] = b.val[i], w[m++] = b.c[i];
    }
    int cut = 0;
    if (m > K) {  // subtract the (K+1)-th largest count from every counter
        int top[K + 1], t = 0;  // the K+1 largest counts, in decreasing order (insertion into a tiny array)
        for (int i = 0; i < m; ++i) {
            int x = w[i], j;
            if (t < K + 1) j = t++;
            else if (x > top[K]) j = K;
            else continue;
            while (j > 0 && top[j - 1] < x) top[j] = top[j - 1], --j;
            top[j] = x;
        }
        cut = top[K];
    }
    Summary r;
    for (int i = 0; i < m; ++i)
        if (w[i] > cut) r.val[r.cnt] = v[i], r.c[r.cnt++] = w[i] - cut;
    return r;
}

static char buf[1 << 16];
static int blen = 0, bpos = 0;
int rd() {
    auto gc = [&]() -> int {
        if (bpos == blen) {
            blen = (int)fread(buf, 1, sizeof buf, stdin), bpos = 0;
            if (blen <= 0) return -1;
        }
        return buf[bpos++];
    };
    int c = gc(), x = 0;
    while (c < '0' || c > '9') c = gc();
    while (c >= '0' && c <= '9') x = x * 10 + (c - '0'), c = gc();
    return x;
}

int main() {
    int n = rd(), q = rd();
    vector<int> a(n + 1);
    vector<vector<int>> pos(n + 1);
    int sz = 1;
    while (sz < n) sz *= 2;
    vector<Summary> tree(2 * sz);  // iterative segment tree, leaf of position i at sz + i - 1
    for (int i = 1; i <= n; ++i) {
        a[i] = rd(), pos[a[i]].push_back(i);
        Summary& leaf = tree[sz + i - 1];
        leaf.cnt = 1, leaf.val[0] = a[i], leaf.c[0] = 1;
    }
    for (int p = sz - 1; p >= 1; --p) tree[p] = merge(tree[2 * p], tree[2 * p + 1]);
    vector<char> out;
    out.reserve(8 * q);
    while (q--) {
        int l = rd(), r = rd(), k = rd();
        Summary s;  // merge order does not matter: Theorem 3 holds for any tree shape
        for (int lo = l + sz - 1, hi = r + sz; lo < hi; lo /= 2, hi /= 2) {
            if (lo & 1) s = merge(s, tree[lo++]);
            if (hi & 1) s = merge(s, tree[--hi]);
        }
        int best = -1;
        for (int i = 0; i < s.cnt; ++i) {
            int x = s.val[i];
            long long f = upper_bound(pos[x].begin(), pos[x].end(), r) - lower_bound(pos[x].begin(), pos[x].end(), l);
            if (f * k > r - l + 1 && (best == -1 || x < best)) best = x;
        }
        char tmp[16];
        int len = snprintf(tmp, sizeof tmp, "%d\n", best);
        out.insert(out.end(), tmp, tmp + len);
    }
    fwrite(out.data(), 1, out.size(), stdout);
    return 0;
}
