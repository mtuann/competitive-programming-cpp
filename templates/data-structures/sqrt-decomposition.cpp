// Template: sqrt decomposition with block lazy tags
// Signal: range add, range assign and range sum on an array of n values, with n and q small enough for
//         O(sqrt n) per operation, and you want blocks instead of a lazy segment tree.
// Assumes: 0-based cells, so cell i is in block i / B and block b starts at b * B (no -1 shifts); inclusive ranges [l, r]; block b is [lo(b), hi(b)]. 1-based judge input is converted once where it is read.
// Exposes: SqrtRange s(values) or s(values, block_size); s.range_add(l, r, x), s.range_set(l, r, x),
//          s.range_sum(l, r) -> long long (cells l..r, 0-based, inclusive; l > r is empty).
// Complexity: O(sqrt n) per operation, O(n) memory.
// Main trap: changing single cells of a block before its tags are pushed into them.
// Idea: blocks of B consecutive cells (B = sqrt n by default). Every block keeps the sum of its cells and two tags:
//   is_set[b], setv[b]  every cell of the block equals setv[b] (the stored cells a[i] are stale)
//   add[b]              add[b] is added to every cell of the block
// so the true value of cell i in block b is  (is_set[b] ? setv[b] : a[i]) + add[b].
// An operation on [l, r] touches at most two partial blocks cell by cell and tags every whole block between.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/sqrt-decomposition/

#include <algorithm>
#include <cmath>
#include <iostream>
#include <vector>

using namespace std;

struct SqrtRange {
    int n, B, nb;
    vector<long long> a;                // cell values, valid only where the block has no set tag
    vector<long long> sum, add, setv;   // per block: true sum, add tag, set value
    vector<char> is_set;                // per block: set tag present

    explicit SqrtRange(const vector<long long> &init, int block = 0)
        : n((int)init.size()), B(block > 0 ? block : max(1, (int)sqrt((double)init.size()))),
          nb((n + B - 1) / B), a(init), sum(nb, 0), add(nb, 0), setv(nb, 0), is_set(nb, 0) {
        for (int i = 0; i < n; ++i) sum[i / B] += a[i];
    }

    int lo(int b) const { return b * B; }                    // first cell of block b
    int hi(int b) const { return min(n, (b + 1) * B) - 1; } // last cell of block b (inclusive)
    long long len(int b) const { return hi(b) - lo(b) + 1; }
    long long value(int i) const { int b = i / B; return (is_set[b] ? setv[b] : a[i]) + add[b]; }

    // Write the tags of block b into its cells, so the cells can be changed one by one.
    void push(int b) {
        if (!is_set[b] && add[b] == 0) return;
        for (int i = lo(b); i <= hi(b); ++i) a[i] = (is_set[b] ? setv[b] : a[i]) + add[b];
        is_set[b] = 0, add[b] = 0;
    }

    // Shared shape: part(b, from, to) for the partial blocks at the ends, whole(b) for every block in between.
    template <class Whole, class Part>
    void visit(int l, int r, Whole whole, Part part) {
        if (l > r) return;
        int bl = l / B, br = r / B;
        if (bl == br) { part(bl, l, r); return; }
        part(bl, l, hi(bl));
        for (int b = bl + 1; b < br; ++b) whole(b);
        part(br, lo(br), r);
    }

    void range_add(int l, int r, long long x) {
        visit(l, r,
              [&](int b) { add[b] += x, sum[b] += x * len(b); },
              [&](int b, int from, int to) {
                  push(b);
                  for (int i = from; i <= to; ++i) a[i] += x;
                  sum[b] += x * (to - from + 1);
              });
    }

    void range_set(int l, int r, long long x) {
        visit(l, r,
              [&](int b) { is_set[b] = 1, setv[b] = x, add[b] = 0, sum[b] = x * len(b); },
              [&](int b, int from, int to) {
                  push(b);
                  for (int i = from; i <= to; ++i) sum[b] += x - a[i], a[i] = x;
              });
    }

    long long range_sum(int l, int r) {
        long long s = 0;
        visit(l, r,
              [&](int b) { s += sum[b]; },
              [&](int b, int from, int to) {
                  long long cnt = to - from + 1;
                  if (is_set[b]) { s += setv[b] * cnt; }
                  else for (int i = from; i <= to; ++i) s += a[i];
                  s += add[b] * cnt;
              });
        return s;
    }
};

// Demo: CSES 1735 input format ("1 a b x" add, "2 a b x" set, "3 a b" sum; 1-based, inclusive).
int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, q;
    if (!(cin >> n >> q)) return 0;
    vector<long long> t(n);
    for (auto &x : t) cin >> x;
    SqrtRange s(t);
    while (q--) {
        int type, l, r;
        cin >> type >> l >> r;
        --l, --r;  // 1-based [l, r] -> 0-based, still inclusive
        if (type == 3) { cout << s.range_sum(l, r) << '\n'; continue; }
        long long x;
        cin >> x;
        if (type == 1) s.range_add(l, r, x);
        else s.range_set(l, r, x);
    }
    return 0;
}
