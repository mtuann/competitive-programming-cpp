// Template: shoelace area (and boundary lattice points for Pick's theorem)
// Signal: area of a polygon whose vertices are given in boundary order (either direction).
// Assumes: vertices p[0..n-1] in a 0-based vector, in boundary order; the edge after p[i] goes to p[(i + 1) % n]
//          (the closing edge p[n-1] -> p[0] is included); integer coordinates, |x|, |y| <= 1e9 (each term is at most
//          2e18 in absolute value and the __int128 sum is exact; a simple polygon's |2A| <= 8e18 fits long long);
//          y points up, so counter-clockwise order gives a positive result. Simple polygon for "area".
// Exposes: twice_signed_area(poly) -> 2 * signed area as __int128 (> 0 counter-clockwise, < 0 clockwise);
//          print_area_exact(area2) prints |area2| / 2 with ".0" or ".5"; boundary_points(poly) -> lattice points on
//          the boundary (sum of gcd(|dx|, |dy|)), for Pick's theorem 2A = 2I + B - 2.
// Complexity: O(n) time (O(n log C) for boundary_points), O(1) extra memory.
// Main trap: forgetting the closing edge, or a long long running sum: each term fits, but partial sums of a
//            simple polygon with |coordinates| <= 1e9 can pass 9.2e18 (the topic page has an 18-vertex example).
// Demo output: 16.0 (twice the area is 32 for the square 0..4 x 0..4) then 16 boundary points.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/geometry/polygon-area-point-location/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/geometry/polygon-area-point-location/polygonarea/

#include <algorithm>
#include <iostream>
#include <numeric>
#include <string>
#include <vector>

using namespace std;

using i128 = __int128_t;

struct Point {
    long long x, y;
};

i128 twice_signed_area(const vector<Point> &poly) {
    int n = static_cast<int>(poly.size());
    i128 area2 = 0;
    for (int i = 0; i < n; ++i) {
        int j = (i + 1) % n;
        area2 += static_cast<i128>(poly[i].x) * poly[j].y -
                 static_cast<i128>(poly[i].y) * poly[j].x;
    }
    return area2;
}

long long boundary_points(const vector<Point> &poly) {
    int n = static_cast<int>(poly.size());
    long long b = 0;
    for (int i = 0; i < n; ++i) {
        int j = (i + 1) % n;
        b += gcd(llabs(poly[j].x - poly[i].x), llabs(poly[j].y - poly[i].y));
    }
    return b;
}

static void print_i128(i128 x) {
    if (x == 0) {
        cout << '0';
        return;
    }
    if (x < 0) {
        cout << '-';
        x = -x;
    }
    string s;
    while (x > 0) {
        s.push_back(char('0' + x % 10));
        x /= 10;
    }
    reverse(s.begin(), s.end());
    cout << s;
}

void print_area_exact(i128 area2) {
    if (area2 < 0) area2 = -area2;
    print_i128(area2 / 2);
    cout << (area2 % 2 == 0 ? ".0" : ".5");
}

int main() {
    vector<Point> poly = {
        {0, 0},
        {4, 0},
        {4, 4},
        {0, 4}
    };
    print_area_exact(twice_signed_area(poly));
    cout << '\n' << boundary_points(poly) << '\n';
    return 0;
}
