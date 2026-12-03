// Problem: Moving Robots
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1726
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/probability/movingrobots/
// Idea: for one robot, a distribution DP over the 64 cells: each step moves the mass of a cell equally to its
//       2, 3 or 4 neighbours. The robots move independently, so P(cell c empty) = product over robots r of
//       (1 - p_r(c)); by linearity E[empty cells] = sum over c of that product.
//       O(64 * k * 4) per robot, O(64^2 k) in total; printed with 6 decimals.

#include <iomanip>
#include <iostream>
#include <vector>

using namespace std;

int main() {
    int k;
    cin >> k;
    const int dr[4] = {-1, 1, 0, 0}, dc[4] = {0, 0, -1, 1};
    vector<long double> empty(64, 1.0L);  // empty[c] = P(no robot processed so far ends on c)
    for (int start = 0; start < 64; ++start) {
        vector<long double> p(64, 0.0L);
        p[start] = 1;
        for (int step = 0; step < k; ++step) {
            vector<long double> q(64, 0.0L);
            for (int c = 0; c < 64; ++c) {
                if (p[c] == 0) continue;
                int r = c / 8, col = c % 8, deg = 0;
                for (int d = 0; d < 4; ++d) {
                    int nr = r + dr[d], nc = col + dc[d];
                    if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) ++deg;
                }
                for (int d = 0; d < 4; ++d) {
                    int nr = r + dr[d], nc = col + dc[d];
                    if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) q[nr * 8 + nc] += p[c] / deg;
                }
            }
            p.swap(q);
        }
        for (int c = 0; c < 64; ++c) empty[c] *= 1 - p[c];
    }
    long double ans = 0;
    for (int c = 0; c < 64; ++c) ans += empty[c];
    cout << fixed << setprecision(6) << ans << '\n';
    return 0;
}
