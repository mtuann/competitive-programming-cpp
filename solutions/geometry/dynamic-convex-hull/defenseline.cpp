// Problem: P2521 [HAOI2011] 防线修建
// Judge: Luogu
// Source URL: https://www.luogu.com.cn/problem/P2521
// Topic: geometry, dynamic convex hull (deletions replayed backwards)
// Idea: every operation is known in advance, so read them all, build the upper chain of the cities that are never
// removed, and walk through the operations from the last to the first: a removal becomes an insertion into an
// insert-only chain. The chain keeps its length; each query copies the current length.
// Limits: m <= 1e5, q <= 2e5, coordinates <= 1e4; O((m + q) log m).

#include <cmath>
#include <cstdio>
#include <iterator>
#include <map>
#include <vector>

using namespace std;

using ll = long long;

ll cross(ll ax, ll ay, ll bx, ll by, ll cx, ll cy) { return (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); }

struct UpperHull {
    map<ll, ll> h;
    double length = 0;

    using It = map<ll, ll>::iterator;

    static double dist(It l, It r) { return sqrt((double)((r->first - l->first) * (r->first - l->first) + (r->second - l->second) * (r->second - l->second))); }

    bool covers(ll x, ll y) const {
        auto r = h.lower_bound(x);
        if (r == h.end()) return false;
        if (r->first == x) return y <= r->second;
        if (r == h.begin()) return false;
        auto l = prev(r);
        return cross(l->first, l->second, r->first, r->second, x, y) <= 0;
    }

    void erase(It it) {  // joins the two neighbors
        bool has_l = it != h.begin(), has_r = next(it) != h.end();
        if (has_l) length -= dist(prev(it), it);
        if (has_r) length -= dist(it, next(it));
        if (has_l && has_r) length += dist(prev(it), next(it));
        h.erase(it);
    }

    bool useless(It b) const {
        if (b == h.begin() || next(b) == h.end()) return false;
        It a = prev(b), c = next(b);
        return cross(a->first, a->second, b->first, b->second, c->first, c->second) >= 0;
    }

    void add(ll x, ll y) {
        if (covers(x, y)) return;
        auto same = h.find(x);
        if (same != h.end()) erase(same);
        It it = h.emplace(x, y).first;
        bool has_l = it != h.begin(), has_r = next(it) != h.end();
        if (has_l && has_r) length -= dist(prev(it), next(it));
        if (has_l) length += dist(prev(it), it);
        if (has_r) length += dist(it, next(it));
        while (next(it) != h.end() && useless(next(it))) erase(next(it));
        while (it != h.begin() && useless(prev(it))) erase(prev(it));
    }
};

int main() {
    ll n, cx, cy;
    int m, q;
    if (scanf("%lld %lld %lld %d", &n, &cx, &cy, &m) != 4) return 0;
    vector<ll> x(m + 1), y(m + 1);
    for (int i = 1; i <= m; ++i) scanf("%lld %lld", &x[i], &y[i]);
    scanf("%d", &q);
    vector<int> op(q);                  // city removed by this operation, 0 for a query
    vector<char> removed(m + 1, 0);
    for (int i = 0; i < q; ++i) {
        int t;
        scanf("%d", &t);
        if (t == 2) continue;
        scanf("%d", &op[i]);
        if (removed[op[i]]) op[i] = -1;  // removed twice: only the first removal counts
        else removed[op[i]] = 1;
    }

    UpperHull up;
    up.add(0, 0), up.add(n, 0), up.add(cx, cy);
    for (int i = 1; i <= m; ++i)
        if (!removed[i]) up.add(x[i], y[i]);

    vector<double> answer(q);
    for (int i = q - 1; i >= 0; --i) {
        if (op[i] > 0) up.add(x[op[i]], y[op[i]]);
        else if (op[i] == 0) answer[i] = up.length;
    }
    for (int i = 0; i < q; ++i)
        if (op[i] == 0) printf("%.2f\n", answer[i]);
    return 0;
}
