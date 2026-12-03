// Template: convex hull trick with a deque (monotone case), minimum.
// Signal: dp[i] = c_i + min over j < i of (m_j * x_i + b_j), the slopes m_j arrive in NON-INCREASING order and the
//   query points x_i in NON-DECREASING order (e.g. CSES Monster Game I).
// State: the deque holds the lines of the lower envelope, slopes strictly decreasing from front to back; the front
//   line is the best one at the last query point and every later query.
// Assumes: add_line in non-increasing slope order, query in non-decreasing x; integers with |m|, |x| <= ~1e9 and
//   |b| <= ~1e18 (cross products are compared in __int128, values must fit in long long).
// Exposes: MonotoneCht with add_line(m, b), query(x) (min of m * x + b over the added lines; needs one line), size().
// Complexity: amortized O(1) per call (every line is pushed and popped at most once).
// Main trap: comparing intersections in double (wrong when two crossings are closer than 1e-7 near x = 1e9) or with
//   long long products (they reach 4e27 at these limits): compare cross products in __int128.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/dp/cht-li-chao/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/dp/cht-li-chao/monstergame1/

#include <cassert>
#include <deque>
#include <iostream>

using namespace std;

struct MonotoneCht {
    struct Line {
        long long m, b;
        long long eval(long long x) const { return m * x + b; }
    };
    deque<Line> hull;  // slopes strictly decreasing from front to back

    // b (the middle line) is useless if c overtakes a no later than b does: x(a, c) <= x(a, b).
    static bool useless(const Line &a, const Line &b, const Line &c) {
        // x(a, c) = (c.b - a.b) / (a.m - c.m), x(a, b) = (b.b - a.b) / (a.m - b.m), both denominators > 0
        return (__int128)(c.b - a.b) * (a.m - b.m) <= (__int128)(b.b - a.b) * (a.m - c.m);
    }

    void add_line(long long m, long long b) {
        Line l{m, b};
        if (!hull.empty() && hull.back().m == m) {  // equal slopes: keep the lower one
            if (hull.back().b <= b) return;
            hull.pop_back();
        }
        while (hull.size() >= 2 && useless(hull[hull.size() - 2], hull.back(), l)) hull.pop_back();
        hull.push_back(l);
    }

    long long query(long long x) {
        assert(!hull.empty());
        while (hull.size() >= 2 && hull[1].eval(x) <= hull[0].eval(x)) hull.pop_front();
        return hull.front().eval(x);
    }

    size_t size() const { return hull.size(); }
};

int main() {
    // CSES Monster Game I sample: x = 100, s = 20 30 30 50 90, f = 90 60 20 20 10 -> 4800.
    long long s[] = {20, 30, 30, 50, 90}, f[] = {90, 60, 20, 20, 10};
    MonotoneCht cht;
    cht.add_line(100, 0);  // the initial skill factor, no time spent yet
    long long dp = 0;
    for (int i = 0; i < 5; ++i) {
        dp = cht.query(s[i]);   // kill monster i with the best previous skill factor
        cht.add_line(f[i], dp); // afterwards the skill factor is f[i]
    }
    cout << dp << '\n';  // 4800
    return 0;
}
