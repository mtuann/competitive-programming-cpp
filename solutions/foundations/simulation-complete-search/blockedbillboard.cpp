// Problem: Blocked Billboard (USACO 2017 December, Bronze, problem 1)
// Judge: USACO
// Source URL: https://usaco.org/index.php?page=viewproblem2&cpid=759
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/foundations/simulation-complete-search/blockedbillboard/
// Visible area = area(b1) + area(b2) - area(b1 n truck) - area(b2 n truck). The billboards share no area, so the
// truck never hides the same unit cell twice. Rectangles are half-open [x1, x2) x [y1, y2) (templates/foundations/rectangles.cpp).
// The USACO judge reads billboard.in and writes billboard.out; this file uses standard input and output.
#include <algorithm>
#include <iostream>

using namespace std;

struct Rect {
    long long x1, y1, x2, y2;  // [x1, x2) x [y1, y2)
};

long long area(const Rect &r) {
    long long w = max(0LL, r.x2 - r.x1);  // clamp: no overlap means width 0, not a negative width
    long long h = max(0LL, r.y2 - r.y1);
    return w * h;
}

Rect intersect(const Rect &a, const Rect &b) {
    return {max(a.x1, b.x1), max(a.y1, b.y1), min(a.x2, b.x2), min(a.y2, b.y2)};
}

int main() {
    Rect b1, b2, truck;
    cin >> b1.x1 >> b1.y1 >> b1.x2 >> b1.y2;
    cin >> b2.x1 >> b2.y1 >> b2.x2 >> b2.y2;
    cin >> truck.x1 >> truck.y1 >> truck.x2 >> truck.y2;
    cout << area(b1) + area(b2) - area(intersect(b1, truck)) - area(intersect(b2, truck)) << '\n';
    return 0;
}
