// Problem: Big Brother
// Judge: Kattis
// Source URL: https://open.kattis.com/problems/bigbrother
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/geometry/half-plane-intersection/bigbrother/

#include <algorithm>
#include <cmath>
#include <deque>
#include <iomanip>
#include <iostream>
#include <vector>

using namespace std;

static constexpr long double EPS = 1e-12L;

struct Point {
    long double x, y;
    Point operator+(const Point &other) const { return {x + other.x, y + other.y}; }
    Point operator-(const Point &other) const { return {x - other.x, y - other.y}; }
    Point operator*(long double k) const { return {x * k, y * k}; }
};

long double cross(const Point &a, const Point &b) {
    return a.x * b.y - a.y * b.x;
}

long double dot(const Point &a, const Point &b) {
    return a.x * b.x + a.y * b.y;
}

struct HalfPlane {
    Point p;
    Point pq;
    long double angle;

    HalfPlane() = default;
    HalfPlane(Point a, Point b) : p(a), pq(b - a), angle(atan2l(pq.y, pq.x)) {}

    bool outside(const Point &r) const {
        return cross(pq, r - p) < -EPS;
    }
};

bool parallel(const HalfPlane &a, const HalfPlane &b) {
    return fabsl(cross(a.pq, b.pq)) <= EPS;
}

bool same_direction(const HalfPlane &a, const HalfPlane &b) {
    return parallel(a, b) && dot(a.pq, b.pq) > 0;
}

bool halfplane_cmp(const HalfPlane &a, const HalfPlane &b) {
    if (!same_direction(a, b)) return a.angle < b.angle;
    return cross(a.pq, b.p - a.p) < 0;
}

Point line_intersection(const HalfPlane &a, const HalfPlane &b) {
    long double t = cross(b.p - a.p, b.pq) / cross(a.pq, b.pq);
    return a.p + a.pq * t;
}

vector<Point> halfplane_intersection(vector<HalfPlane> hps) {
    sort(hps.begin(), hps.end(), halfplane_cmp);
    vector<HalfPlane> filtered;
    for (const HalfPlane &hp : hps) {
        if (!filtered.empty() && same_direction(filtered.back(), hp)) continue;
        filtered.push_back(hp);
    }
    hps.swap(filtered);

    deque<HalfPlane> dq;
    deque<Point> pts;
    for (const HalfPlane &hp : hps) {
        while (dq.size() > 1 && hp.outside(pts.back())) {
            dq.pop_back();
            pts.pop_back();
        }
        while (dq.size() > 1 && hp.outside(pts.front())) {
            dq.pop_front();
            pts.pop_front();
        }
        if (!dq.empty() && parallel(dq.back(), hp)) {
            return {};
        }
        if (!dq.empty()) pts.push_back(line_intersection(dq.back(), hp));
        dq.push_back(hp);
    }

    while (dq.size() > 2 && dq.front().outside(pts.back())) {
        dq.pop_back();
        pts.pop_back();
    }
    while (dq.size() > 2 && dq.back().outside(pts.front())) {
        dq.pop_front();
        pts.pop_front();
    }

    if (dq.size() < 3 || parallel(dq.front(), dq.back())) return {};
    pts.push_back(line_intersection(dq.back(), dq.front()));
    return vector<Point>(pts.begin(), pts.end());
}

long double signed_area2(const vector<Point> &poly) {
    long double s = 0;
    for (int i = 0; i < static_cast<int>(poly.size()); ++i) {
        s += cross(poly[i], poly[(i + 1) % static_cast<int>(poly.size())]);
    }
    return s;
}

long double polygon_area(const vector<Point> &poly) {
    return fabsl(signed_area2(poly)) / 2.0L;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    cin >> n;
    vector<Point> poly(n);
    for (Point &p : poly) cin >> p.x >> p.y;

    bool ccw = signed_area2(poly) > 0;
    vector<HalfPlane> hps;
    hps.reserve(n);
    for (int i = 0; i < n; ++i) {
        Point a = poly[i];
        Point b = poly[(i + 1) % n];
        if (ccw) {
            hps.emplace_back(a, b);
        } else {
            hps.emplace_back(b, a);
        }
    }

    vector<Point> kernel = halfplane_intersection(hps);
    long double area = polygon_area(kernel);
    if (area < 1e-15L) area = 0.0L;

    cout << fixed << setprecision(10) << area << '\n';
    return 0;
}
