// Template: insert-only convex hull (upper and lower chains in two ordered maps)
// Signal: points are added online, and between insertions you are asked "is q inside the hull?", the area or the
//         perimeter of the hull; also deletions only, when the input can be read first and replayed backwards.
// Assumes: integer coordinates with |x|, |y| <= 10^9 (the cross products are exact in long long, see the page);
//          y points up; no indices: a chain is a std::map from x to y. Duplicates and collinear points allowed.
// Exposes: UpperHull {covers(x, y), add(x, y), h, area2, length};
//          InsertHull {add(x, y), contains(x, y) (border included), twice_area(), perimeter()}.
// Complexity: amortized O(log n) per add, O(log n) per contains, O(1) for the area and the perimeter; O(n) memory.
// Main trap: equal x. A chain keeps one y per x (the highest for the upper chain, the lowest for the lower one);
//            and a new point must be tested with covers() first, then pop on BOTH sides, as long as needed.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/geometry/dynamic-convex-hull/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/geometry/dynamic-convex-hull/professorstask/

#include <cmath>
#include <iostream>
#include <iterator>
#include <map>

using namespace std;

using ll = long long;
using Chain = map<ll, ll>;  // x -> y

// cross(b - a, c - a): > 0 left turn, < 0 right turn, 0 collinear.
ll cross(ll ax, ll ay, ll bx, ll by, ll cx, ll cy) { return (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); }

struct UpperHull {
    Chain h;              // corners from left to right; every three neighbors make a strict right turn
    __int128 area2 = 0;   // twice the signed area between the chain and the line y = 0
    long double length = 0;

    using It = Chain::iterator;

    // Is (x, y) on or below the chain, with x inside its x-range?
    bool covers(ll x, ll y) const {
        auto r = h.lower_bound(x);
        if (r == h.end()) return false;
        if (r->first == x) return y <= r->second;
        if (r == h.begin()) return false;
        auto l = prev(r);
        return cross(l->first, l->second, r->first, r->second, x, y) <= 0;
    }

    // Adds (sign = 1) or removes (sign = -1) the edge l -> r in the two sums.
    void edge(It l, It r, int sign) {
        ll dx = r->first - l->first, dy = r->second - l->second;
        area2 += (__int128)sign * dx * (l->second + r->second);
        length += sign * hypotl(dx, dy);
    }

    // Removes the corner it and joins its two neighbors when both exist.
    void erase(It it) {
        bool has_l = it != h.begin(), has_r = next(it) != h.end();
        if (has_l) edge(prev(it), it, -1);
        if (has_r) edge(it, next(it), -1);
        if (has_l && has_r) edge(prev(it), next(it), 1);
        h.erase(it);
    }

    // Is the corner b (with neighbors on both sides) no longer a strict right turn?
    bool useless(It b) const {
        if (b == h.begin() || next(b) == h.end()) return false;
        It a = prev(b), c = next(b);
        return cross(a->first, a->second, b->first, b->second, c->first, c->second) >= 0;
    }

    // Returns false when (x, y) changes nothing.
    bool add(ll x, ll y) {
        if (covers(x, y)) return false;
        auto same = h.find(x);
        if (same != h.end()) erase(same);  // a lower point with the same x
        It it = h.emplace(x, y).first;
        bool has_l = it != h.begin(), has_r = next(it) != h.end();
        if (has_l && has_r) edge(prev(it), next(it), -1);
        if (has_l) edge(prev(it), it, 1);
        if (has_r) edge(it, next(it), 1);
        while (next(it) != h.end() && useless(next(it))) erase(next(it));
        while (it != h.begin() && useless(prev(it))) erase(prev(it));
        return true;
    }
};

struct InsertHull {
    UpperHull up, down;  // down holds (x, -y): the lower chain is the upper chain of the mirrored points

    bool add(ll x, ll y) {
        bool a = up.add(x, y), b = down.add(x, -y);
        return a || b;
    }
    bool contains(ll x, ll y) const { return up.covers(x, y) && down.covers(x, -y); }
    __int128 twice_area() const { return up.area2 + down.area2; }

    long double perimeter() const {  // a segment counts twice (there and back), a single point gives 0
        if (up.h.empty()) return 0;
        auto left = up.h.begin()->second + down.h.begin()->second;    // vertical edge at the smallest x
        auto right = up.h.rbegin()->second + down.h.rbegin()->second;  // and at the largest x
        return up.length + down.length + left + right;
    }
};

int main() {
    InsertHull hull;
    hull.add(0, 0), hull.add(2, 0), hull.add(2, 2);
    cout << hull.contains(1, 0) << ' ' << hull.contains(0, 2) << '\n';  // 1 0
    hull.add(0, 2);
    cout << hull.contains(1, 1) << ' ' << hull.contains(20, -1) << '\n';  // 1 0
    cout << (ll)hull.twice_area() << ' ' << (double)hull.perimeter() << '\n';  // 8 8
    return 0;
}
