// Template: CDQ divide and conquer for offline 3D dominance sums
// Signal: points (a, b, c) with weights and queries (a, b, c), all known in advance; each query asks for the total
// weight of the points with a <= A, b <= B and c <= C (three "<=" conditions: time, x, y; or index, value, ...).
// Assumes: non-strict <= in all three keys (for "<" pass key - 1 on integers); points and queries are "items"
// (id = -1 for a point, id = 0..q-1 for a query); a point and a query with equal (a, b, c) DO meet (points sort
// first at equal keys). c is compressed inside. Ids of queries are 0..q-1 and answers come back in that order.
// Exposes: cdq_dominance(items, q) -> vector<long long> ans (ans[id] for each query);
// Fenwick (1-based add / sum) used on the compressed c.
// Complexity: O(n log^2 n) time for n = items.size() (log n levels, each a merge by b plus Fenwick operations on c),
// O(n) memory; the recursion depth is about log2 n.
// Main trap: equal keys. Sorting only by a and splitting in the middle can put a point after an equal query (it is
// then never counted); the sort by (a, b, c, point first) fixes it. The Fenwick tree must be cleaned after each merge.
// Demo: Library Checker "Point Add Rectangle Sum" sample, written as items (prints 11 1111 111000).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/cdq-divide-and-conquer/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/cdq-divide-and-conquer/pointaddrectanglesum/

#include <algorithm>
#include <array>
#include <iostream>
#include <vector>

using namespace std;

struct Fenwick {  // 1-based: add(i, d) for 1 <= i <= n, sum(r) = d[1] + ... + d[r]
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
    long long a, b, c;  // the three keys
    long long w;        // weight of a point (ignored for a query)
    int id;             // -1: point; 0..q-1: query
};

struct CDQ {
    vector<Item> v, buf;
    vector<int> rc;  // compressed c of v[i], kept in step with v (1-based ranks)
    vector<int> rbuf;
    vector<long long> ans;
    Fenwick bit;
    explicit CDQ(int k) : bit(k) {}

    void solve(int l, int r) {  // items v[l..r), sorted by (a, b, c, point first); returns them sorted by b
        if (r - l <= 1) return;
        int m = (l + r) / 2;
        solve(l, m);  // left half: every key a here is <= every a on the right
        solve(m, r);
        // both halves are now sorted by b: merge them, letting left points reach right queries
        int i = l, k = l;
        for (int j = m; j < r; ++j) {
            while (i < m && v[i].b <= v[j].b) {  // ties: the left item first (b_left <= b_right counts)
                if (v[i].id < 0) bit.add(rc[i], v[i].w);
                buf[k] = v[i], rbuf[k++] = rc[i++];
            }
            if (v[j].id >= 0) ans[v[j].id] += bit.sum(rc[j]);  // left points with b and c <= this query's
            buf[k] = v[j], rbuf[k++] = rc[j];
        }
        for (int t = l; t < i; ++t)  // undo exactly the additions of this merge
            if (v[t].id < 0) bit.add(rc[t], -v[t].w);
        while (i < m) buf[k] = v[i], rbuf[k++] = rc[i++];
        for (int t = l; t < r; ++t) v[t] = buf[t], rc[t] = rbuf[t];
    }
};

vector<long long> cdq_dominance(vector<Item> items, int q) {
    sort(items.begin(), items.end(), [](const Item& x, const Item& y) {
        if (x.a != y.a) return x.a < y.a;
        if (x.b != y.b) return x.b < y.b;
        if (x.c != y.c) return x.c < y.c;
        return x.id < y.id;  // a point (-1) before a query with the same keys
    });
    vector<long long> cs;
    for (const Item& it : items) cs.push_back(it.c);
    sort(cs.begin(), cs.end());
    cs.erase(unique(cs.begin(), cs.end()), cs.end());
    CDQ cdq((int)cs.size());
    int n = (int)items.size();
    cdq.rc.resize(n), cdq.rbuf.resize(n), cdq.buf.resize(n), cdq.ans.assign(q, 0);
    for (int i = 0; i < n; ++i) cdq.rc[i] = int(lower_bound(cs.begin(), cs.end(), items[i].c) - cs.begin()) + 1;
    cdq.v = std::move(items);
    cdq.solve(0, n);
    return cdq.ans;
}

int main() {
    // Point Add Rectangle Sum sample: a = time (event index), b = x, c = y. A rectangle [l, r) x [d, u) is four
    // corner queries "x <= X, y <= Y" with signs: F(r-1, u-1) - F(l-1, u-1) - F(r-1, d-1) + F(l-1, d-1).
    vector<Item> items;
    long long pts[4][3] = {{0, 0, 1}, {0, 2, 10}, {2, 0, 100}, {2, 2, 1000}};
    int t = 0;
    for (auto& p : pts) items.push_back({t++, p[0], p[1], p[2], -1});
    vector<array<long long, 4>> rect;  // l d r u, in order of the queries
    auto ask = [&](long long l, long long d, long long r, long long u) {
        int qi = (int)rect.size() * 4;
        rect.push_back({l, d, r, u});
        long long xs[2] = {r - 1, l - 1}, ys[2] = {u - 1, d - 1};
        for (int i = 0; i < 2; ++i)
            for (int j = 0; j < 2; ++j) items.push_back({t, xs[i], ys[j], 0, qi + 2 * i + j});
        ++t;
    };
    ask(0, 0, 2, 3);
    ask(0, 0, 3, 3);
    items.push_back({t++, 2, 2, 10000, -1});
    items.push_back({t++, 1, 1, 100000, -1});
    ask(1, 1, 3, 3);
    vector<long long> f = cdq_dominance(items, (int)rect.size() * 4);
    for (size_t k = 0; k < rect.size(); ++k)
        cout << f[4 * k] - f[4 * k + 1] - f[4 * k + 2] + f[4 * k + 3] << ' ';  // 11 1111 111000
    cout << '\n';
    return 0;
}
