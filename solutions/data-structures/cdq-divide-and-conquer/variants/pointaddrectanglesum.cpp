// Problem: Point Add Rectangle Sum
// Judge: Library Checker
// Source URL: https://judge.yosupo.jp/problem/point_add_rectangle_sum
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/cdq-divide-and-conquer/pointaddrectanglesum/
// Idea: compressed 2D Fenwick tree. Every point that will ever exist (the N initial ones and the added ones) is known
// after reading the input, so build, for each node i of a Fenwick tree over the x ranks, the sorted list ys[i] of the
// y values of the points whose x rank it covers, plus an inner Fenwick tree over ys[i]. Then events are processed in
// order, online with respect to each other: an add is O(log^2) inner updates, a rectangle [l, r) x [d, u) is four
// prefix queries "x <= X, y <= Y".
// Convention: x compressed to ranks 1..K (1-based Fenwick), inner positions 1..|ys[i]|.
// Complexity: O(P log^2 P) time for P = N + Q points, O(P log P) memory.

#include <algorithm>
#include <iostream>
#include <string>
#include <vector>

using namespace std;

struct Event { int type; long long a, b, c, d; };   // type 0: add (x, y, w); type 1: rect (l, d, r, u)

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, q;
    cin >> n >> q;
    vector<Event> ev;                                  // the initial points become add events
    ev.reserve(n + q);
    for (int i = 0; i < n; ++i) {
        long long x, y, w;
        cin >> x >> y >> w;
        ev.push_back({0, x, y, w, 0});
    }
    for (int i = 0; i < q; ++i) {
        int t;
        cin >> t;
        if (t == 0) {
            long long x, y, w;
            cin >> x >> y >> w;
            ev.push_back({0, x, y, w, 0});
        } else {
            long long l, d, r, u;
            cin >> l >> d >> r >> u;
            ev.push_back({1, l, d, r, u});
        }
    }

    vector<long long> xs;
    for (const auto& e : ev) if (e.type == 0) xs.push_back(e.a);
    sort(xs.begin(), xs.end());
    xs.erase(unique(xs.begin(), xs.end()), xs.end());
    int K = (int)xs.size();
    auto xrank = [&](long long x) { return int(lower_bound(xs.begin(), xs.end(), x) - xs.begin()) + 1; };

    vector<vector<long long>> ys(K + 1);               // ys[i]: y values of the points under Fenwick node i
    for (const auto& e : ev)
        if (e.type == 0)
            for (int i = xrank(e.a); i <= K; i += i & -i) ys[i].push_back(e.b);
    vector<vector<long long>> bit(K + 1);
    for (int i = 1; i <= K; ++i) {
        sort(ys[i].begin(), ys[i].end());
        ys[i].erase(unique(ys[i].begin(), ys[i].end()), ys[i].end());
        bit[i].assign(ys[i].size() + 1, 0);
    }

    auto add = [&](long long x, long long y, long long w) {
        for (int i = xrank(x); i <= K; i += i & -i) {
            int m = (int)ys[i].size();
            for (int j = int(lower_bound(ys[i].begin(), ys[i].end(), y) - ys[i].begin()) + 1; j <= m; j += j & -j)
                bit[i][j] += w;
        }
    };
    auto prefix = [&](long long X, long long Y) {      // total weight with x <= X and y <= Y
        long long s = 0;
        for (int i = int(upper_bound(xs.begin(), xs.end(), X) - xs.begin()); i > 0; i -= i & -i)
            for (int j = int(upper_bound(ys[i].begin(), ys[i].end(), Y) - ys[i].begin()); j > 0; j -= j & -j)
                s += bit[i][j];
        return s;
    };

    string out;
    for (const auto& e : ev) {
        if (e.type == 0) {
            add(e.a, e.b, e.c);
        } else {                                       // [l, r) x [d, u) = four inclusive prefix corners
            long long l = e.a, d = e.b, r = e.c, u = e.d;
            long long ans = prefix(r - 1, u - 1) - prefix(l - 1, u - 1) - prefix(r - 1, d - 1) + prefix(l - 1, d - 1);
            out += to_string(ans);
            out += '\n';
        }
    }
    cout << out;
    return 0;
}
