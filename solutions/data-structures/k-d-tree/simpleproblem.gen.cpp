// Test generator for Luogu P4148: N <= 5e5, at most 2e5 operations, answers fit in int, arguments XORed with the
// last answer. The plain operations are made first, their answers computed offline (CDQ divide and conquer over time),
// and the arguments encoded at the end.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  N <= 6, at most 14 operations; readable
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = 5e5, 2e5 operations; shape by seed % 5: 0 random points, random rectangles; 1 first 150000 insertions
//          (more than 2^17: the 18th tree of a forest), then queries; 2 points in increasing x and y (a diagonal: an unbalanced tree
//          without rebuilds); 3 thin full-height and full-width strips (the sqrt(n) shape); 4 all points in one cell
//          or in one column
// Edge cases:
//   1. the official sample
//   2. N = 1: repeated additions to the only cell
//   3. a query before any addition (the answer is 0)
//   4. only the terminator
//   5. an answer of 2^31 - 1, used to decode the next operations
//   6. 64 additions in one column, a query after each (ties in x in every rebuild)
//   7. the four corners and the border of the largest board
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

using ll = long long;
mt19937_64 rng;
ll rnd(ll lo, ll hi) { return lo + (ll)(rng() % (unsigned long long)(hi - lo + 1)); }

struct Op {
    int type;
    ll a, b, c, d;                                    // 1 x y A   or   2 x1 y1 x2 y2
};
struct Item {
    int x, y, id, sign;                               // id = -1: a point of weight w, else a prefix query
    ll w;
};
vector<ll> bit, ans;
void cdq(vector<Item>& v, int l, int r) {             // items in time order; afterwards [l, r) is sorted by x
    if (r - l <= 1) return;
    int m = (l + r) / 2, i = l;
    cdq(v, l, m), cdq(v, m, r);
    for (int j = m; j < r; ++j) {
        if (v[j].id < 0) continue;
        for (; i < m && v[i].x <= v[j].x; ++i)
            if (v[i].id < 0) for (int k = v[i].y; k < (int)bit.size(); k += k & -k) bit[k] += v[i].w;
        for (int k = v[j].y; k > 0; k -= k & -k) ans[v[j].id] += v[j].sign * bit[k];
    }
    while (i-- > l) if (v[i].id < 0) for (int k = v[i].y; k < (int)bit.size(); k += k & -k) bit[k] -= v[i].w;
    inplace_merge(v.begin() + l, v.begin() + m, v.begin() + r, [](const Item& a, const Item& b) { return a.x < b.x; });
}

void print(int n, const vector<Op>& ops) {
    vector<Item> v;
    for (int i = 0; i < (int)ops.size(); ++i) {
        const Op& o = ops[i];
        if (o.type == 1) v.push_back({(int)o.a, (int)o.b, -1, 0, o.c});
        else
            for (int s = 0; s < 4; ++s)
                v.push_back({(int)(s & 1 ? o.a - 1 : o.c), (int)(s & 2 ? o.b - 1 : o.d), i, s == 0 || s == 3 ? 1 : -1, 0});
    }
    bit.assign(n + 1, 0), ans.assign(ops.size(), 0);
    cdq(v, 0, v.size());
    string out = to_string(n) + '\n';
    ll last = 0;
    for (int i = 0; i < (int)ops.size(); ++i) {
        const Op& o = ops[i];
        out += to_string(o.type);
        for (ll c : {o.a, o.b, o.c}) out += ' ' + to_string(c ^ last);
        if (o.type == 2) out += ' ' + to_string(o.d ^ last), last = ans[i];
        out += '\n';
    }
    cout << out + "3\n";
}

Op query(int n) {
    ll a = rnd(1, n), b = rnd(1, n), c = rnd(1, n), d = rnd(1, n);
    return {2, min(a, c), min(b, d), max(a, c), max(b, d)};
}

bool edge(int c) {
    vector<Op> v;
    const int N = 500000;
    switch (c) {
        case 1: print(4, {{1, 2, 3, 3, 0}, {2, 1, 1, 3, 3}, {1, 1 ^ 3, 1 ^ 3, 1 ^ 3, 0}, {2, 1 ^ 3, 1 ^ 3, 3, 7 ^ 3}}); return true;
        case 2:
            for (int i = 1; i <= 9; ++i) v.push_back({1, 1, 1, i, 0}), v.push_back({2, 1, 1, 1, 1});
            print(1, v);
            return true;
        case 3: print(5, {{2, 1, 1, 5, 5}, {1, 3, 3, 7, 0}, {2, 3, 3, 3, 3}, {2, 1, 1, 2, 5}}); return true;
        case 4: print(3, {}); return true;
        case 5: print(10, {{1, 4, 4, 2147483647, 0}, {2, 1, 1, 10, 10}, {2, 4, 5, 10, 10}, {2, 4, 4, 4, 4}, {2, 1, 1, 3, 10}}); return true;
        case 6:
            for (int i = 1; i <= 64; ++i) v.push_back({1, 7, i * 37 % 64 + 1, i, 0}), v.push_back({2, 7, 10, 7, 40});
            print(64, v);
            return true;
        case 7: print(N, {{1, 1, 1, 1, 0}, {1, N, N, 2, 0}, {1, 1, N, 4, 0}, {1, N, 1, 8, 0}, {2, 1, 1, N, N}, {2, 2, 1, N, N - 1}, {2, N, N, N, N}, {2, 1, 2, N - 1, N}}); return true;
    }
    return false;
}

int main(int argc, char** argv) {
    ll seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<Op> v;
    if (mode == "max") {
        const int N = 500000, Q = 199999, shape = seed % 5;
        for (int i = 0; i < Q; ++i) {
            bool add = shape == 1 ? i < 150000 : shape == 3 ? i < Q / 2 : rng() % 2;
            if (!add) {
                Op o = query(N);
                if (shape == 3 && rng() % 2) o = {2, N / 2 + rnd(-2000, 0), 1, N / 2 + rnd(0, 2000), N};
                else if (shape == 3) o = {2, 1, N / 2 + rnd(-2000, 0), N, N / 2 + rnd(0, 2000)};
                v.push_back(o);
            } else if (shape == 2) v.push_back({1, 1 + 2 * i, 1 + 2 * i, rnd(1, 10000), 0});
            else if (shape == 4) v.push_back({1, N / 2, rng() % 2 ? N / 2 : rnd(1, N), rnd(1, 10000), 0});
            else v.push_back({1, rnd(1, N), rnd(1, N), rnd(1, 10000), 0});
        }
        print(N, v);
        return 0;
    }
    int n = rnd(1, 6), q = rnd(1, 14);
    for (int i = 0; i < q; ++i) v.push_back(rng() % 2 ? Op{1, rnd(1, n), rnd(1, n), rnd(1, 9), 0} : query(n));
    print(n, v);
    return 0;
}
