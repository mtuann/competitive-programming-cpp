// Template: Manhattan distance tricks: the (x + y, x - y) rotation to Chebyshev distance, the farthest pair
// (online), the sum over all pairs, and the 2^(d-1) sign masks for d dimensions
// Signal: |x1 - x2| + |y1 - y2| ("grid / taxicab / king-free moves"), "maximum Manhattan distance", "the farthest
//         point from each query", Chebyshev distance max(|dx|, |dy|) ("king moves") that you want to turn into sums.
// Assumes: integer coordinates with |x|, |y| <= 10^9 (u = x + y and v = x - y fit in long long with room; distances
//          up to 4 * 10^9 do NOT fit in int); points are added one at a time or given in a 0-based vector.
// Exposes: manhattan(a, b), chebyshev(a, b), rotate(p) = (x + y, x - y) with manhattan(a, b) = chebyshev(rotate(a),
//          rotate(b)); FarthestPair {add(p), best()} = max Manhattan distance among the points added so far, O(1) each;
//          sum_all_pairs(pts) = sum of Manhattan distances over all pairs in __int128, O(n log n);
//          max_manhattan_kd(pts) for d-dimensional points (vector<vector<long long>>), O(n * d * 2^(d-1)).
// Complexity: O(1) per add / query; O(n log n) for the sum (two sorts); O(n) memory for the sum, O(1) otherwise.
// Main trap: int overflow of the differences (4 * 10^9), using only x + y (the farthest pair may need x - y), and
//            adding the largest |dx| and the largest |dy| of different pairs.
// Demo input: n, then n lines "x y". Demo output: after each point, the largest distance so far (CSES 3410).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/geometry/manhattan-distance/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/geometry/manhattan-distance/maximummanhattandistances/

#include <algorithm>
#include <climits>
#include <cstdio>
#include <string>
#include <vector>

using namespace std;

using ll = long long;

struct Point {
    ll x, y;
};

ll manhattan(const Point& a, const Point& b) { return llabs(a.x - b.x) + llabs(a.y - b.y); }
ll chebyshev(const Point& a, const Point& b) { return max(llabs(a.x - b.x), llabs(a.y - b.y)); }
// |dx| + |dy| = max(|dx + dy|, |dx - dy|): Manhattan distance = Chebyshev distance of the rotated points.
Point rotate(const Point& p) { return {p.x + p.y, p.x - p.y}; }

struct FarthestPair {
    ll mxu = LLONG_MIN, mnu = LLONG_MAX, mxv = LLONG_MIN, mnv = LLONG_MAX;
    void add(const Point& p) {
        ll u = p.x + p.y, v = p.x - p.y;
        mxu = max(mxu, u), mnu = min(mnu, u), mxv = max(mxv, v), mnv = min(mnv, v);
    }
    ll best() const { return max(mxu - mnu, mxv - mnv); }  // 0 for one point; call after at least one add
};

// Sum of |dx| + |dy| over all unordered pairs: each coordinate separately, sorted, value * (rank - (n - 1 - rank)).
__int128 sum_all_pairs(const vector<Point>& pts) {
    __int128 total = 0;
    int n = pts.size();
    for (int c = 0; c < 2; ++c) {
        vector<ll> a(n);
        for (int i = 0; i < n; ++i) a[i] = c == 0 ? pts[i].x : pts[i].y;
        sort(a.begin(), a.end());
        for (int i = 0; i < n; ++i) total += (__int128)a[i] * (2 * i - (n - 1));
    }
    return total;
}

// d dimensions: the farthest pair is max over sign masks s (first sign fixed to +) of max_i s.p_i - min_i s.p_i.
ll max_manhattan_kd(const vector<vector<ll>>& pts) {
    int d = pts.empty() ? 0 : pts[0].size();
    ll best = 0;
    for (int mask = 0; mask < (1 << max(d - 1, 0)); ++mask) {
        ll mx = LLONG_MIN, mn = LLONG_MAX;
        for (auto& p : pts) {
            ll s = 0;
            for (int j = 0; j < d; ++j) s += (j > 0 && (mask >> (j - 1) & 1)) ? -p[j] : p[j];
            mx = max(mx, s), mn = min(mn, s);
        }
        best = max(best, mx - mn);
    }
    return best;
}

string to_string128(__int128 v) {
    if (v == 0) return "0";
    bool neg = v < 0;
    string s;
    while (v != 0) s += char('0' + (int)(neg ? -(v % 10) : v % 10)), v /= 10;
    if (neg) s += '-';
    reverse(s.begin(), s.end());
    return s;
}

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    FarthestPair fp;
    string out;
    for (int i = 0; i < n; ++i) {
        Point p;
        scanf("%lld %lld", &p.x, &p.y);
        fp.add(p);
        out += to_string(fp.best()) + '\n';
    }
    fputs(out.c_str(), stdout);
    return 0;
}
