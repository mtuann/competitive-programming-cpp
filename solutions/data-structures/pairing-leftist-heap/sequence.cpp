// Problem: P4331 [BalticOI 2004] Sequence (Day1)
// Judge: Luogu (Special Judge: any optimal sequence is accepted)
// Source URL: https://www.luogu.com.cn/problem/P4331
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/pairing-leftist-heap/sequence/
// n <= 1e6, 0 <= t_i <= 2e9. Find a strictly increasing integer sequence z minimizing sum |t_i - z_i|; print
// the minimum, then z_1..z_n.
// u_i = t_i - i turns "z strictly increasing" into "w = z - i non-decreasing" with the same cost. Scan left
// to right keeping a stack of blocks, each with one value (its median). A new element is a block of its
// own; while the top block's median is smaller than the one below it, merge the two. A block keeps the
// smaller half of its elements (ceil(len / 2) of them) in a leftist MAX-heap whose top is the median; a
// merge melds the two heaps and pops the largest until ceil(len / 2) remain. O(n log n).
// Built on templates/data-structures/leftist-heap-meldable-pq.cpp: same merge, max-heap order, no DSU.

#include <cstdio>
#include <cstdlib>
#include <utility>
#include <vector>

using namespace std;

struct LeftistMaxHeap {
    vector<long long> key;
    vector<int> lc, rc, dist;

    explicit LeftistMaxHeap(int n) : key(n + 1), lc(n + 1), rc(n + 1), dist(n + 1, 1) { dist[0] = 0; }

    int merge(int x, int y) {  // roots (0 = empty) -> root of the union; the larger key on top
        if (!x || !y) return x | y;
        if (key[y] > key[x]) swap(x, y);
        rc[x] = merge(rc[x], y);
        if (dist[lc[x]] < dist[rc[x]]) swap(lc[x], rc[x]);
        dist[x] = dist[rc[x]] + 1;
        return x;
    }

    int pop(int r) { return merge(lc[r], rc[r]); }
};

static char ibuf[1 << 24];  // n <= 1e6 lines of at most 11 characters
size_t ilen, ipos;
long long read_int() {
    while (ipos < ilen && (ibuf[ipos] < '0' || ibuf[ipos] > '9') && ibuf[ipos] != '-') ++ipos;
    bool neg = ipos < ilen && ibuf[ipos] == '-';
    if (neg) ++ipos;
    long long x = 0;
    while (ipos < ilen && ibuf[ipos] >= '0' && ibuf[ipos] <= '9') x = x * 10 + (ibuf[ipos++] - '0');
    return neg ? -x : x;
}

int main() {
    ilen = fread(ibuf, 1, sizeof(ibuf), stdin);
    int n = (int)read_int();
    if (n <= 0) return 0;
    LeftistMaxHeap h(n);
    vector<long long> u(n + 1);
    for (int i = 1; i <= n; ++i) u[i] = read_int() - i, h.key[i] = u[i];

    // block b: heap root[b], elements [l[b], r[b]], heap size sz[b] = ceil((r - l + 1) / 2)
    vector<int> root(n + 1), l(n + 1), r(n + 1), sz(n + 1);
    int top = 0;
    for (int i = 1; i <= n; ++i) {
        ++top;
        root[top] = i, l[top] = r[top] = i, sz[top] = 1;
        while (top > 1 && h.key[root[top]] < h.key[root[top - 1]]) {
            --top;
            root[top] = h.merge(root[top], root[top + 1]);
            sz[top] += sz[top + 1];
            r[top] = r[top + 1];
            int keep = (r[top] - l[top] + 2) / 2;
            while (sz[top] > keep) root[top] = h.pop(root[top]), --sz[top];
        }
    }

    long long cost = 0;  // up to 1e6 * 2e9: long long
    for (int b = 1; b <= top; ++b)
        for (int i = l[b]; i <= r[b]; ++i) cost += llabs(u[i] - h.key[root[b]]);

    vector<char> out;
    out.reserve((size_t)n * 13 + 24);
    auto put = [&](long long x) {
        char s[24];
        int len = 0;
        bool neg = x < 0;
        if (neg) x = -x;
        do s[len++] = char('0' + x % 10), x /= 10;
        while (x);
        if (neg) out.push_back('-');
        while (len) out.push_back(s[--len]);
        out.push_back('\n');
    };
    put(cost);
    for (int b = 1; b <= top; ++b)
        for (int i = l[b]; i <= r[b]; ++i) put(h.key[root[b]] + i);  // z_i = w_i + i
    fwrite(out.data(), 1, out.size(), stdout);
    return 0;
}
