// Template: direction sweep (all O(n^2) directions of point pairs, with the points kept in projection order)
// Signal: for a base pair (i, j), the third point with a given / smallest / largest triangle area; how many points
//         lie on each side of every line through two points; something that depends on the order of all points along
//         a rotating direction; n up to about 2000-5000.
// Assumes: points in a 0-based vector<Pt>, pairwise distinct, integer |x|, |y| <= 1e9 (every cross product below is at
//          most 8 * (1e9)^2 = 8e18 < 2^63; safe up to |x|, |y| <= 2^30 - 1). Collinear points are allowed.
//          The functions sort the vector by (x, y); all indices and positions are 0-based in that order.
// Exposes: direction_sweep(p, visit): visit(ord, k) before each swap, the pair is ord[k], ord[k + 1]; return true to
//          stop. direction_sweep_blocks(p, visit): visit(ord, blocks) once per direction, blocks = [l, r] of collinear
//          points, reversed after the call. triangle_with_area2(p, t, tri), smallest_area2(p), largest_area2(p).
// Complexity: n (n - 1) / 2 events: O(n^2 log n) time, O(n^2) memory (8 bytes per pair).
// Main trap: points not sorted by (x, y) first: then the starting order is not the order of the first direction and the
//            two points of an event are not adjacent.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/geometry/direction-sweep-duality/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/geometry/direction-sweep-duality/largetriangle/

#include <algorithm>
#include <array>
#include <iostream>
#include <numeric>
#include <utility>
#include <vector>

using namespace std;

using ll = long long;

struct Pt {
    ll x, y;
};
Pt operator-(const Pt &a, const Pt &b) { return {a.x - b.x, a.y - b.y}; }
ll cross(const Pt &u, const Pt &v) { return u.x * v.y - u.y * v.x; }

// Sorts p by (x, y) and returns the pairs i < j by the angle of p[j] - p[i], which lies in (-90, 90] degrees.
vector<pair<int, int>> sorted_pairs(vector<Pt> &p) {
    sort(p.begin(), p.end(), [](const Pt &a, const Pt &b) { return a.x != b.x ? a.x < b.x : a.y < b.y; });
    int n = p.size();
    vector<pair<int, int>> ev;
    ev.reserve((size_t)n * (n - 1) / 2);
    for (int i = 0; i < n; ++i)
        for (int j = i + 1; j < n; ++j) ev.push_back({i, j});
    sort(ev.begin(), ev.end(), [&](const pair<int, int> &e, const pair<int, int> &f) {
        ll c = cross(p[e.second] - p[e.first], p[f.second] - p[f.first]);
        return c != 0 ? c > 0 : e < f;  // equal directions: by (i, j), so collinear points also swap as neighbors
    });
    return ev;
}

// ord lists the points from the far right of the current direction to its far left.
template <class Visit>
void direction_sweep(vector<Pt> &p, Visit visit) {
    vector<pair<int, int>> ev = sorted_pairs(p);
    int n = p.size();
    vector<int> ord(n), pos(n);
    iota(ord.begin(), ord.end(), 0);
    iota(pos.begin(), pos.end(), 0);
    for (auto [i, j] : ev) {
        int k = pos[i];  // the invariant: pos[j] == k + 1
        if (visit(ord, k)) return;
        swap(ord[k], ord[k + 1]);
        pos[i] = k + 1, pos[j] = k;
    }
}

// Points a, b, c (indices into the sorted p) with twice the area equal to t >= 1.
bool triangle_with_area2(vector<Pt> &p, ll t, array<int, 3> &tri) {
    bool found = false;
    direction_sweep(p, [&](const vector<int> &ord, int k) {
        Pt a = p[ord[k]], d = p[ord[k + 1]] - a;
        for (ll want : {t, -t}) {  // left of a -> b, then right of it
            auto it = partition_point(ord.begin(), ord.end(), [&](int q) { return cross(d, p[q] - a) < want; });
            if (it != ord.end() && cross(d, p[*it] - a) == want) {
                tri = {ord[k], ord[k + 1], *it};
                return found = true;
            }
        }
        return false;
    });
    return found;
}

// Twice the largest triangle area (0 when all points are collinear): the third point is at an end of the order.
ll largest_area2(vector<Pt> &p) {
    ll best = 0;
    direction_sweep(p, [&](const vector<int> &ord, int k) {
        Pt a = p[ord[k]], d = p[ord[k + 1]] - a;
        best = max({best, cross(d, p[ord.back()] - a), -cross(d, p[ord[0]] - a)});
        return false;
    });
    return best;
}

// Twice the smallest triangle area (0 when three points are collinear; -1 when n < 3): the third point is a neighbor.
ll smallest_area2(vector<Pt> &p) {
    ll best = -1;
    direction_sweep(p, [&](const vector<int> &ord, int k) {
        Pt a = p[ord[k]], d = p[ord[k + 1]] - a;
        for (int t : {k - 1, k + 2})
            if (t >= 0 && t < (int)ord.size()) {
                ll area = abs(cross(d, p[ord[t]] - a));
                if (best < 0 || area < best) best = area;
            }
        return false;
    });
    return best;
}

// One call per distinct direction. Each block [l, r] of positions is one line with at least two points.
template <class Visit>
void direction_sweep_blocks(vector<Pt> &p, Visit visit) {
    vector<pair<int, int>> ev = sorted_pairs(p), blocks;
    int n = p.size();
    vector<int> ord(n), pos(n), last(n, -1);
    iota(ord.begin(), ord.end(), 0);
    iota(pos.begin(), pos.end(), 0);
    vector<char> inner(n, 0);  // inner[k]: position k is in a block, but not its first position
    for (size_t s = 0, e; s < ev.size(); s = e) {
        Pt d = p[ev[s].second] - p[ev[s].first];
        for (e = s; e < ev.size() && cross(d, p[ev[e].second] - p[ev[e].first]) == 0; ++e) {
            int l = pos[ev[e].first], r = pos[ev[e].second];
            inner[r] = 1, last[l] = max(last[l], r);
        }
        blocks.clear();
        for (size_t q = s; q < e; ++q) {
            int l = pos[ev[q].first];
            if (!inner[l] && last[l] >= 0) blocks.push_back({l, last[l]}), last[l] = -1;
        }
        visit(ord, blocks);
        for (auto [l, r] : blocks) {
            reverse(ord.begin() + l, ord.begin() + r + 1);
            for (int k = l; k <= r; ++k) pos[ord[k]] = k, inner[k] = 0, last[k] = -1;
        }
    }
}

int main() {
    // The worked example of the page: a triangle of area 3 (twice: 6), then the smallest and largest doubled areas.
    vector<Pt> p = {{0, 6}, {2, 1}, {3, 3}, {4, 6}, {6, 3}};
    array<int, 3> t{};
    if (triangle_with_area2(p, 6, t))
        for (int i : t) cout << '(' << p[i].x << ", " << p[i].y << ") ";
    cout << smallest_area2(p) << ' ' << largest_area2(p) << '\n';
    return 0;
}
