// Problem: Ordered Set
// Judge: Library Checker (ordered_set)
// Source URL: https://judge.yosupo.jp/problem/ordered_set
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/b-trees/orderedset/
// Route: offline. Every value that can ever be in S (the a_i and the x of the insert queries) is known after
// reading the input, so compress them to ranks 1..m and keep a Fenwick tree of 0/1 counts over the ranks.
//   count_le(x)  = prefix(number of values <= x)
//   kth(k)       = Fenwick descent (binary lifting) to the smallest rank with prefix >= k
//   prev_le(x)   = kth(count_le(x)) when count_le(x) > 0
//   next_ge(x)   = kth(count_le(x - 1) + 1) when that is <= |S|
// Complexity: O((N + Q) log (N + Q)) time, O(N + Q) memory.

#include <algorithm>
#include <cstdio>
#include <vector>

using namespace std;

int main() {
    int n, q;
    if (scanf("%d %d", &n, &q) != 2) return 0;
    vector<int> a(n), t(q), x(q);
    for (int& v : a) scanf("%d", &v);
    for (int i = 0; i < q; i++) scanf("%d %d", &t[i], &x[i]);

    vector<int> vals(a);                                    // every value that can be inserted
    for (int i = 0; i < q; i++)
        if (t[i] == 0) vals.push_back(x[i]);
    sort(vals.begin(), vals.end());
    vals.erase(unique(vals.begin(), vals.end()), vals.end());
    int m = (int)vals.size();

    vector<int> bit(m + 1, 0);                              // 1-based Fenwick tree of counts over ranks
    vector<char> in(m + 1, 0);                              // in[r] = value of rank r is in S
    int total = 0;
    auto add = [&](int i, int d) { for (; i <= m; i += i & -i) bit[i] += d; };
    auto prefix = [&](int i) { int s = 0; for (; i > 0; i -= i & -i) s += bit[i]; return s; };
    auto rank_of = [&](int v) { return int(lower_bound(vals.begin(), vals.end(), v) - vals.begin()) + 1; };
    auto count_le = [&](long long v) {                      // number of elements of S that are <= v
        return prefix(int(upper_bound(vals.begin(), vals.end(), v) - vals.begin()));
    };
    int LOG = 1;
    while ((1 << LOG) <= m) LOG++;
    auto kth = [&](int k) {                                 // value of the k-th smallest, 1 <= k <= total
        int pos = 0;
        for (int step = 1 << LOG; step > 0; step >>= 1)
            if (pos + step <= m && bit[pos + step] < k) {
                pos += step;
                k -= bit[pos];
            }
        return vals[pos];                                   // rank pos + 1, stored at index pos
    };
    auto insert = [&](int v) {
        int r = rank_of(v);
        if (!in[r]) in[r] = 1, add(r, 1), total++;
    };

    for (int v : a) insert(v);
    for (int i = 0; i < q; i++) {
        int v = x[i];
        if (t[i] == 0) {
            insert(v);
        } else if (t[i] == 1) {                             // a value never inserted is not in vals: no-op
            int r = rank_of(v);
            if (r <= m && vals[r - 1] == v && in[r]) in[r] = 0, add(r, -1), total--;
        } else if (t[i] == 2) {
            printf("%d\n", v <= total ? kth(v) : -1);
        } else if (t[i] == 3) {
            printf("%d\n", count_le(v));
        } else if (t[i] == 4) {
            int c = count_le(v);
            printf("%d\n", c > 0 ? kth(c) : -1);
        } else {
            int c = count_le((long long)v - 1);
            printf("%d\n", c < total ? kth(c + 1) : -1);
        }
    }
    return 0;
}
