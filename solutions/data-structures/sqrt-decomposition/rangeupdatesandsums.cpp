// Problem: Range Updates and Sums
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1735
// Topic: sqrt decomposition with block lazy tags (add and assign)
// Page: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/sqrt-decomposition/
// Idea: cut the array into blocks of B = sqrt(n) cells. Each block keeps its sum, an "assign" tag and an
// "add" tag; the value of a cell is (assigned ? set value : stored value) + add. An operation on a range
// changes at most two partial blocks cell by cell (after writing their tags into the cells) and only
// tags the whole blocks between: O(sqrt n) per operation, O((n + q) sqrt n) in total, O(n) memory.
// Sums reach 2e5 * (1e6 + 2e5 * 1e6) ~ 4e16, so long long.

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
    int hi(int b) const { return min(n, (b + 1) * B); }     // one past the last cell of block b
    long long len(int b) const { return hi(b) - lo(b); }
    long long value(int i) const { int b = i / B; return (is_set[b] ? setv[b] : a[i]) + add[b]; }

    // Write the tags of block b into its cells, so the cells can be changed one by one.
    void push(int b) {
        if (!is_set[b] && add[b] == 0) return;
        for (int i = lo(b); i < hi(b); ++i) a[i] = (is_set[b] ? setv[b] : a[i]) + add[b];
        is_set[b] = 0, add[b] = 0;
    }

    // Shared shape: part(b, from, to) for the partial blocks at the ends, whole(b) for every block in between.
    template <class Whole, class Part>
    void visit(int l, int r, Whole whole, Part part) {
        if (l >= r) return;
        int bl = l / B, br = (r - 1) / B;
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
                  for (int i = from; i < to; ++i) a[i] += x;
                  sum[b] += x * (to - from);
              });
    }

    void range_set(int l, int r, long long x) {
        visit(l, r,
              [&](int b) { is_set[b] = 1, setv[b] = x, add[b] = 0, sum[b] = x * len(b); },
              [&](int b, int from, int to) {
                  push(b);
                  for (int i = from; i < to; ++i) sum[b] += x - a[i], a[i] = x;
              });
    }

    long long range_sum(int l, int r) {
        long long s = 0;
        visit(l, r,
              [&](int b) { s += sum[b]; },
              [&](int b, int from, int to) {
                  long long cnt = to - from;
                  if (is_set[b]) { s += setv[b] * cnt; }
                  else for (int i = from; i < to; ++i) s += a[i];
                  s += add[b] * cnt;
              });
        return s;
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, q;
    cin >> n >> q;
    vector<long long> t(n);
    for (auto &x : t) cin >> x;
    SqrtRange s(t);

    while (q--) {
        int type, a, b;
        cin >> type >> a >> b;
        --a;  // 1-based inclusive [a, b] -> 0-based half-open [a - 1, b)
        if (type == 3) {
            cout << s.range_sum(a, b) << '\n';
            continue;
        }
        long long x;
        cin >> x;
        if (type == 1) s.range_add(a, b, x);
        else s.range_set(a, b, x);
    }
    return 0;
}
