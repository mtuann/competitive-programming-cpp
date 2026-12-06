// Problem: Distinct Values Queries
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1734
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/offline-tricks/distinctvaluesqueries/
// Idea: Mo's algorithm instead of the right-endpoint sweep. Compress the values to ranks 0..m-1, keep cnt[rank] for
// the current window [L, R] and the number of ranks with cnt > 0; moving one end changes one count, O(1).
// Queries are sorted by (block of l, r) with blocks of n / sqrt(q) and the r order flipped on odd blocks.
// Convention: the input is 1-based and inclusive; the window works on 0-based [L, R].
// Complexity: O(n sqrt(q) + q log q) time, O(n + q) memory.

#include <algorithm>
#include <cmath>
#include <iostream>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, q;
    cin >> n >> q;
    vector<int> a(n);
    for (int &x : a) cin >> x;
    vector<int> vals(a);
    sort(vals.begin(), vals.end());
    vals.erase(unique(vals.begin(), vals.end()), vals.end());
    for (int &x : a) x = lower_bound(vals.begin(), vals.end(), x) - vals.begin();

    vector<int> ql(q), qr(q), order(q);
    for (int i = 0; i < q; ++i) {
        cin >> ql[i] >> qr[i];
        --ql[i], --qr[i];
        order[i] = i;
    }
    int block = max(1, (int)(n / sqrt((double)q)));
    sort(order.begin(), order.end(), [&](int x, int y) {
        int bx = ql[x] / block, by = ql[y] / block;
        if (bx != by) return bx < by;
        return (bx & 1) ? qr[x] > qr[y] : qr[x] < qr[y];
    });

    vector<int> cnt(vals.size(), 0), ans(q);
    int distinct = 0, L = 0, R = -1;  // empty window
    auto add = [&](int i) { if (cnt[a[i]]++ == 0) ++distinct; };
    auto remove = [&](int i) { if (--cnt[a[i]] == 0) --distinct; };
    for (int id : order) {
        while (R < qr[id]) add(++R);
        while (L > ql[id]) add(--L);
        while (R > qr[id]) remove(R--);
        while (L < ql[id]) remove(L++);
        ans[id] = distinct;
    }
    for (int x : ans) cout << x << '\n';
    return 0;
}
