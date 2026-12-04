// Template: axis-aligned rectangles: area, intersection, union area of two or three, bounding box.
// Use when: rectangles with sides parallel to the axes are given by two opposite corners, and the question is
//           an overlap, a visible or covered area, or the smallest rectangle that contains several others.
// Assumes: integer corners, lower-left (x1, y1) and upper-right (x2, y2); a rectangle is the half-open region
//          [x1, x2) x [y1, y2): it covers the unit cells (x, y) with x1 <= x < x2 and y1 <= y < y2, so its area
//          is (x2 - x1) * (y2 - y1) and two rectangles that only touch share no area. A rectangle with
//          x1 >= x2 or y1 >= y2 is empty (area 0). |coordinates| <= 1e9, so every area fits in long long.
// Exposes: Rect { x1, y1, x2, y2 }, area(r), intersect(a, b) (possibly empty), overlaps(a, b) (positive area),
//          union_area(a, b), union_area(a, b, c), bounding_box(a, b) (a and b non-empty).
// Complexity: O(1) each.
// Main trap: an intersection with no overlap has a negative width; clamp it to 0 (area() does), never
//            multiply two raw differences.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/foundations/simulation-complete-search/
//   Note:  https://mtuann.github.io/competitive-programming-cpp/practice/ladders/foundations/simulation-complete-search/blockedbillboard/

#include <algorithm>
#include <iostream>

using namespace std;

struct Rect {
    long long x1, y1, x2, y2;  // [x1, x2) x [y1, y2)
};

long long area(const Rect &r) {
    long long w = max(0LL, r.x2 - r.x1);  // clamp: an empty rectangle has width 0
    long long h = max(0LL, r.y2 - r.y1);
    return w * h;
}

Rect intersect(const Rect &a, const Rect &b) {
    return {max(a.x1, b.x1), max(a.y1, b.y1), min(a.x2, b.x2), min(a.y2, b.y2)};  // empty if they miss
}

bool overlaps(const Rect &a, const Rect &b) { return area(intersect(a, b)) > 0; }

long long union_area(const Rect &a, const Rect &b) { return area(a) + area(b) - area(intersect(a, b)); }

long long union_area(const Rect &a, const Rect &b, const Rect &c) {
    // inclusion-exclusion: |A u B u C| = |A u B| + |C| - (|A n C| + |B n C| - |A n B n C|),
    // grouped so that no partial sum exceeds 8e18 (the three single areas alone can reach 1.2e19)
    long long c_inside = area(intersect(a, c)) + area(intersect(b, c)) - area(intersect(intersect(a, b), c));
    return union_area(a, b) + area(c) - c_inside;
}

Rect bounding_box(const Rect &a, const Rect &b) {
    return {min(a.x1, b.x1), min(a.y1, b.y1), max(a.x2, b.x2), max(a.y2, b.y2)};
}

int main() {
    Rect a{1, 2, 3, 5}, b{6, 0, 10, 4}, truck{2, 1, 8, 3};  // the Blocked Billboard sample
    cout << area(a) + area(b) - area(intersect(a, truck)) - area(intersect(b, truck)) << '\n';  // 17
    cout << union_area(a, b, truck) << '\n';  // 6 + 16 + 12 - 0 - 1 - 4 + 0 = 29
    Rect box = bounding_box(a, b);
    cout << box.x1 << ' ' << box.y1 << ' ' << box.x2 << ' ' << box.y2 << '\n';  // 1 0 10 5
    return 0;
}
