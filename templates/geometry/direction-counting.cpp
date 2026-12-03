// Template: counting geometry by direction classes (fix an anchor, reduce every vector to a canonical direction)
// Signal: count triples (or pairs) of points with a relation that is local to one point: right angle at it,
//         collinear through it, same slope from it; n up to a few thousand, so O(n^2 log n) fits.
// Assumes: points in a 0-based vector<Pt>, pairwise distinct, integer coordinates with |x|, |y| <= 1e9
//          (differences up to 2e9, kept in long long). A direction is the reduced vector (dx / g, dy / g),
//          g = gcd(|dx|, |dy|), with the sign fixed by dx > 0, or dx == 0 and dy > 0: a LINE direction
//          (opposite rays share one key). For rays, drop the sign fix.
// Exposes: Pt, Dir, line_dir(dx, dy), perp(d), count_right_triangles(pts), count_collinear_triples(pts).
// Complexity: O(n^2 log n) time (a sort of n - 1 keys per anchor), O(n) extra memory.
// Main trap: a key that is not canonical: unreduced (2, 4) vs (1, 2), or two signs for one line.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/geometry/counting-geometry/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/geometry/counting-geometry/pravo/

#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <numeric>
#include <utility>
#include <vector>

using namespace std;

struct Pt {
    long long x, y;
};

struct Dir {
    long long x, y;
    bool operator<(const Dir &o) const { return x != o.x ? x < o.x : y < o.y; }
    bool operator==(const Dir &o) const { return x == o.x && y == o.y; }
};

Dir line_dir(long long dx, long long dy) {  // (dx, dy) != (0, 0)
    long long g = gcd(llabs(dx), llabs(dy));
    dx /= g, dy /= g;
    if (dx < 0 || (dx == 0 && dy < 0)) dx = -dx, dy = -dy;
    return {dx, dy};
}

Dir perp(const Dir &d) { return line_dir(-d.y, d.x); }  // the line direction at 90 degrees

// The line directions from p[a] to every other point, sorted and grouped: (direction, how many points).
vector<pair<Dir, long long>> direction_classes(const vector<Pt> &p, int a) {
    vector<Dir> dirs;
    for (int j = 0; j < (int)p.size(); ++j)
        if (j != a) dirs.push_back(line_dir(p[j].x - p[a].x, p[j].y - p[a].y));
    sort(dirs.begin(), dirs.end());
    vector<pair<Dir, long long>> cls;
    for (const Dir &d : dirs) {
        if (cls.empty() || !(cls.back().first == d)) cls.push_back({d, 0});
        ++cls.back().second;
    }
    return cls;
}

// Triangles with a right angle; each is counted once, at its right-angle vertex.
long long count_right_triangles(const vector<Pt> &p) {
    long long total = 0;
    for (int a = 0; a < (int)p.size(); ++a) {
        vector<pair<Dir, long long>> cls = direction_classes(p, a);
        for (const auto &[d, c] : cls) {
            Dir q = perp(d);
            if (!(d < q)) continue;  // each pair of perpendicular classes once
            auto it = lower_bound(cls.begin(), cls.end(), make_pair(q, 0LL),
                                  [](const pair<Dir, long long> &u, const pair<Dir, long long> &v) { return u.first < v.first; });
            if (it != cls.end() && it->first == q) total += c * it->second;
        }
    }
    return total;
}

// Triples of points on one line; each is counted at all three of its points, hence the division by 3.
long long count_collinear_triples(const vector<Pt> &p) {
    long long total = 0;
    for (int a = 0; a < (int)p.size(); ++a)
        for (const auto &[d, c] : direction_classes(p, a)) total += c * (c - 1) / 2;
    return total / 3;
}

int main() {
    // PRAVO sample 3: 7 right triangles; the 3 x 3 grid {0, 1, 2}^2 has 8 collinear triples
    vector<Pt> s = {{-1, 1}, {-1, 0}, {0, 0}, {1, 0}, {1, 1}};
    vector<Pt> g;
    for (int x = 0; x < 3; ++x)
        for (int y = 0; y < 3; ++y) g.push_back({x, y});
    cout << count_right_triangles(s) << ' ' << count_collinear_triples(g) << '\n';
    return 0;
}
