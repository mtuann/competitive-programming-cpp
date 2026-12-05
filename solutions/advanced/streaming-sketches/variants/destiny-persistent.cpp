// Problem: Destiny
// Judge: Codeforces
// Source URL: https://codeforces.com/problemset/problem/840/D
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/advanced/streaming-sketches/destiny/
// Limits: 1 <= n, q <= 3*10^5, 1 <= a_i <= n, 1 <= l <= r <= n, 2 <= k <= 5; time 2.5 s, memory 512 MB.
// Idea (persistent segment tree, the deterministic route without sketches): root[i] is a segment tree over the
// values 1..n counting a[1..i]. The occurrences of the values of a node's interval inside a[l..r] are
// cnt(root[r]) - cnt(root[l - 1]). Descend from the root, left child first, only into nodes whose count is
// strictly above len / k: a leaf reached that way is an answer, and the first one is the smallest. At most k - 1
// nodes per level can hold more than len / k of the len elements, so a query visits O(k log n) nodes.
// O((n + q k) log n) time, about 20 * n nodes of memory (under 100 MB).

#include <cstdio>
#include <vector>

using namespace std;

static char buf[1 << 16];
static int blen = 0, bpos = 0;
static inline int readInt() {
    int c = 0, x = 0;
    for (;;) {
        if (bpos == blen) { blen = (int)fread(buf, 1, sizeof buf, stdin), bpos = 0; if (blen <= 0) return 0; }
        c = buf[bpos++];
        if (c >= 0x30 && c <= 0x39) break;
    }
    for (;;) {
        x = x * 10 + (c - 0x30);
        if (bpos == blen) { blen = (int)fread(buf, 1, sizeof buf, stdin), bpos = 0; if (blen <= 0) break; }
        c = buf[bpos++];
        if (c < 0x30 || c > 0x39) break;
    }
    return x;
}

vector<int> L, R, C;  // children and count of every node; node 0 is the empty tree

int insert(int prev, int lo, int hi, int x) {
    int cur = (int)C.size();
    L.push_back(L[prev]), R.push_back(R[prev]), C.push_back(C[prev] + 1);
    if (lo < hi) {
        int mid = (lo + hi) / 2;
        if (x <= mid) { int c = insert(L[prev], lo, mid, x); L[cur] = c; }
        else { int c = insert(R[prev], mid + 1, hi, x); R[cur] = c; }
    }
    return cur;
}

// smallest value in [lo, hi] with (count in u) - (count in v) strictly above len / k, or -1
int find(int u, int v, int lo, int hi, long long len, long long k) {
    if ((long long)(C[u] - C[v]) * k <= len) return -1;
    if (lo == hi) return lo;
    int mid = (lo + hi) / 2;
    int res = find(L[u], L[v], lo, mid, len, k);
    return res != -1 ? res : find(R[u], R[v], mid + 1, hi, len, k);
}

int main() {
    int n = readInt(), q = readInt();
    L.reserve(20 * (size_t)n + 1), R.reserve(20 * (size_t)n + 1), C.reserve(20 * (size_t)n + 1);
    L.push_back(0), R.push_back(0), C.push_back(0);
    vector<int> root(n + 1, 0);
    for (int i = 1; i <= n; ++i) root[i] = insert(root[i - 1], 1, n, readInt());
    vector<char> out;
    out.reserve((size_t)q * 8);
    char tmp[16];
    while (q--) {
        int l = readInt(), r = readInt(), k = readInt();
        int ans = find(root[r], root[l - 1], 1, n, r - l + 1, k);
        int len = snprintf(tmp, sizeof tmp, "%d\n", ans);
        out.insert(out.end(), tmp, tmp + len);
    }
    fwrite(out.data(), 1, out.size(), stdout);
    return 0;
}
