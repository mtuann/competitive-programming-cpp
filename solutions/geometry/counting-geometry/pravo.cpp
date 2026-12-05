// Problem: PRAVO - Tam giac vuong
// Judge: VN SPOJ
// Source URL: https://vn.spoj.com/problems/PRAVO/
// Source contest: COCI 2007/2008, contest 2, task 6 (PRAVOKUTNI)
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/geometry/counting-geometry/pravo/
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/geometry/counting-geometry/
// 3 <= n <= 1500 distinct points, |x|, |y| <= 1e9; count the right triangles. For each point as the right-angle
// vertex, reduce the vectors to the other points to line directions and multiply the sizes of perpendicular classes.

#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <numeric>
#include <vector>

using namespace std;

struct Dir {
    long long x, y;
    bool operator<(const Dir &o) const { return x != o.x ? x < o.x : y < o.y; }
    bool operator==(const Dir &o) const { return x == o.x && y == o.y; }
};

Dir line_dir(long long dx, long long dy) {
    long long g = gcd(llabs(dx), llabs(dy));
    dx /= g, dy /= g;
    if (dx < 0 || (dx == 0 && dy < 0)) dx = -dx, dy = -dy;
    return {dx, dy};
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<long long> x(n), y(n);
    for (int i = 0; i < n; ++i) cin >> x[i] >> y[i];

    long long answer = 0;
    vector<Dir> dirs, cls;
    vector<long long> cnt;
    for (int a = 0; a < n; ++a) {
        dirs.clear(), cls.clear(), cnt.clear();
        for (int j = 0; j < n; ++j)
            if (j != a) dirs.push_back(line_dir(x[j] - x[a], y[j] - y[a]));
        sort(dirs.begin(), dirs.end());
        for (const Dir &d : dirs) {
            if (cls.empty() || !(cls.back() == d)) cls.push_back(d), cnt.push_back(0);
            ++cnt.back();
        }
        for (size_t k = 0; k < cls.size(); ++k) {
            Dir q = line_dir(-cls[k].y, cls[k].x);  // perpendicular line direction
            if (!(cls[k] < q)) continue;           // each pair of perpendicular classes once
            auto it = lower_bound(cls.begin(), cls.end(), q);
            if (it != cls.end() && *it == q) answer += cnt[k] * cnt[it - cls.begin()];
        }
    }
    cout << answer << '\n';
    return 0;
}
