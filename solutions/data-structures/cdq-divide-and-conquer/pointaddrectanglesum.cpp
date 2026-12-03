// Problem: Point Add Rectangle Sum
// Judge: Library Checker
// Source URL: https://judge.yosupo.jp/problem/point_add_rectangle_sum
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/cdq-divide-and-conquer/pointaddrectanglesum/
// Idea: CDQ divide and conquer on time. Every event gets its index t as key a. A point (x, y, w) added at time t is a
// weighted item (t, x, y); a rectangle query [l, r) x [d, u) at time t is four corner queries "x <= X, y <= Y,
// time <= t" with signs: F(r-1, u-1) - F(l-1, u-1) - F(r-1, d-1) + F(l-1, d-1). Each corner is a 3D dominance sum:
// sort by (t, x, y), divide on the index, merge the halves by x, and let left points reach right queries through
// a Fenwick tree on the compressed y.
// Convention: coordinates and times as read (0-based), y compressed to ranks 1..K for the 1-based Fenwick tree;
// query ids 0..4k-1 (four corners per rectangle, in input order).
// Complexity: O(n log^2 n) for n = N + Q_add + 4 Q_rect <= 5e5 items; O(n) memory.

#include <algorithm>
#include <iostream>
#include <string>
#include <vector>

using namespace std;

struct Fenwick {
    int n;
    vector<long long> t;
    explicit Fenwick(int n) : n(n), t(n + 1, 0) {}
    void add(int i, long long d) {
        for (; i <= n; i += i & -i) t[i] += d;
    }
    long long sum(int r) const {
        long long s = 0;
        for (; r > 0; r -= r & -r) s += t[r];
        return s;
    }
};

struct Item {
    long long a, b, c, w;
    int id;  // -1: point
};

struct CDQ {
    vector<Item> v, buf;
    vector<int> rc, rbuf;
    vector<long long> ans;
    Fenwick bit;
    explicit CDQ(int k) : bit(k) {}
    void solve(int l, int r) {
        if (r - l <= 1) return;
        int m = (l + r) / 2;
        solve(l, m);
        solve(m, r);
        int i = l, k = l;
        for (int j = m; j < r; ++j) {
            while (i < m && v[i].b <= v[j].b) {
                if (v[i].id < 0) bit.add(rc[i], v[i].w);
                buf[k] = v[i], rbuf[k++] = rc[i++];
            }
            if (v[j].id >= 0) ans[v[j].id] += bit.sum(rc[j]);
            buf[k] = v[j], rbuf[k++] = rc[j];
        }
        for (int t = l; t < i; ++t)
            if (v[t].id < 0) bit.add(rc[t], -v[t].w);
        while (i < m) buf[k] = v[i], rbuf[k++] = rc[i++];
        for (int t = l; t < r; ++t) v[t] = buf[t], rc[t] = rbuf[t];
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, q;
    cin >> n >> q;
    vector<Item> items;
    items.reserve(n + 4 * (size_t)q);
    long long t = 0;
    for (int i = 0; i < n; ++i) {
        long long x, y, w;
        cin >> x >> y >> w;
        items.push_back({t++, x, y, w, -1});
    }
    int corners = 0;
    for (int i = 0; i < q; ++i) {
        int type;
        cin >> type;
        if (type == 0) {
            long long x, y, w;
            cin >> x >> y >> w;
            items.push_back({t++, x, y, w, -1});
        } else {
            long long l, d, r, u;
            cin >> l >> d >> r >> u;
            long long xs[2] = {r - 1, l - 1}, ys[2] = {u - 1, d - 1};
            for (int a = 0; a < 2; ++a)
                for (int b = 0; b < 2; ++b) items.push_back({t, xs[a], ys[b], 0, corners + 2 * a + b});
            corners += 4;
            ++t;
        }
    }
    // the items are already sorted by time; inside one time only the four corners of one query share a key
    sort(items.begin(), items.end(), [](const Item& x, const Item& y) {
        if (x.a != y.a) return x.a < y.a;
        if (x.b != y.b) return x.b < y.b;
        if (x.c != y.c) return x.c < y.c;
        return x.id < y.id;
    });
    vector<long long> cs;
    for (const Item& it : items) cs.push_back(it.c);
    sort(cs.begin(), cs.end());
    cs.erase(unique(cs.begin(), cs.end()), cs.end());
    int m = (int)items.size();
    CDQ cdq((int)cs.size());
    cdq.rc.resize(m), cdq.rbuf.resize(m), cdq.buf.resize(m), cdq.ans.assign(corners, 0);
    for (int i = 0; i < m; ++i) cdq.rc[i] = int(lower_bound(cs.begin(), cs.end(), items[i].c) - cs.begin()) + 1;
    cdq.v = std::move(items);
    cdq.solve(0, m);

    string out;
    for (int k = 0; k < corners; k += 4) {
        const vector<long long>& f = cdq.ans;
        out += to_string(f[k] - f[k + 1] - f[k + 2] + f[k + 3]) + '\n';
    }
    cout << out;
    return 0;
}
