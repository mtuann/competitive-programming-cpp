// Problem: Distinct Values Queries
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1734
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/offline-tricks/distinctvaluesqueries/
// Idea: offline right-endpoint sweep. Sort the queries by r and sweep i = 1..n. A Fenwick tree holds a 1
// exactly at the last occurrence (so far) of every value; when i = r, the distinct values of [l, r] are
// the 1s inside [l, r]. Values up to 1e9 are compressed with a sorted vector, so last[] is a plain array.
// Convention: a[1..n], Fenwick 1-based, queries [l, r] inclusive and 1-based as read; query ids 0..q-1.
// Complexity: O((n + q) log n) time, O(n + q) memory.

#include <algorithm>
#include <iostream>
#include <string>
#include <vector>

using namespace std;

struct Fenwick {
    int n;
    vector<int> t;
    explicit Fenwick(int n) : n(n), t(n + 1, 0) {}
    void add(int i, int d) {
        for (; i <= n; i += i & -i) t[i] += d;
    }
    int sum(int r) const {
        int s = 0;
        for (; r > 0; r -= r & -r) s += t[r];
        return s;
    }
};

struct Query {
    int l, r, id;
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, q;
    cin >> n >> q;
    vector<int> a(n + 1);
    for (int i = 1; i <= n; ++i) cin >> a[i];

    // coordinate compression: a[i] becomes its rank 0..m-1 among the distinct values
    vector<int> vals(a.begin() + 1, a.end());
    sort(vals.begin(), vals.end());
    vals.erase(unique(vals.begin(), vals.end()), vals.end());
    for (int i = 1; i <= n; ++i) a[i] = int(lower_bound(vals.begin(), vals.end(), a[i]) - vals.begin());

    vector<Query> qs(q);
    for (int j = 0; j < q; ++j) {
        cin >> qs[j].l >> qs[j].r;
        qs[j].id = j;
    }
    sort(qs.begin(), qs.end(), [](const Query& x, const Query& y) { return x.r < y.r; });

    Fenwick bit(n);
    vector<int> last(vals.size(), 0);  // 0 = value not seen yet
    vector<int> ans(q);
    int p = 0;
    for (int i = 1; i <= n; ++i) {
        if (last[a[i]] != 0) bit.add(last[a[i]], -1);  // the older occurrence stops counting
        bit.add(i, +1);
        last[a[i]] = i;
        while (p < q && qs[p].r == i) {  // every query that ends here
            ans[qs[p].id] = bit.sum(qs[p].r) - bit.sum(qs[p].l - 1);
            ++p;
        }
    }

    string out;
    for (int x : ans) out += to_string(x) + '\n';
    cout << out;
    return 0;
}
