// Problem: ABC244 Ex - Linear Maximization
// Judge: AtCoder
// Source URL: https://atcoder.jp/contests/abc244/tasks/abc244_h
// Topic: geometry, dynamic convex hull (insert-only, extreme point in a direction)
// Idea: the maximum of A x + B y is at a corner of the hull: on the upper chain when B >= 0, on the lower chain when
// B < 0. Along the upper chain the edges turn right, so "moving along this edge increases A x + B y" is true for a
// prefix of the edges. Every corner stores its right neighbor, and a second comparison of the set searches by that test.
// Limits: Q <= 2e5, all values up to 1e9 in absolute value; every sum below is at most 4e18 < 2^63.

#include <cstdio>
#include <iterator>
#include <set>

using namespace std;

using ll = long long;

struct Direction {
    ll A, B;  // B >= 0
};

struct Corner {
    ll x, y;
    mutable const Corner* right = nullptr;  // the next corner, nullptr for the last one
    bool operator<(const Corner& o) const { return x < o.x; }
    bool operator<(const Direction& d) const {  // true: the next corner is strictly better
        return right && d.A * (right->x - x) + d.B * (right->y - y) > 0;
    }
};

ll cross(const Corner& a, const Corner& b, const Corner& c) { return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x); }

struct UpperHull {
    set<Corner, less<>> h;

    void add(ll x, ll y) {
        Corner p{x, y};
        auto r = h.lower_bound(p);
        if (r != h.end() && r->x == x) {
            if (r->y >= y) return;
            r = h.erase(r);  // a lower point with the same x; r is now the right neighbor
        } else if (r != h.end() && r != h.begin() && cross(*prev(r), *r, p) <= 0) {
            return;          // on or below the chain
        }
        while (r != h.end() && next(r) != h.end() && cross(p, *r, *next(r)) >= 0) r = h.erase(r);
        while (r != h.begin() && prev(r) != h.begin() && cross(*prev(r, 2), *prev(r), p) >= 0) h.erase(prev(r));
        auto it = h.insert(r, p);
        it->right = r == h.end() ? nullptr : &*r;
        if (it != h.begin()) prev(it)->right = &*it;
    }

    ll best(ll A, ll B) const {
        auto it = h.lower_bound(Direction{A, B});
        return A * it->x + B * it->y;
    }
};

int main() {
    int q;
    if (scanf("%d", &q) != 1) return 0;
    UpperHull up, down;  // down holds (x, -y)
    while (q--) {
        ll x, y, A, B;
        scanf("%lld %lld %lld %lld", &x, &y, &A, &B);
        up.add(x, y), down.add(x, -y);
        printf("%lld\n", B >= 0 ? up.best(A, B) : down.best(A, -B));
    }
    return 0;
}
