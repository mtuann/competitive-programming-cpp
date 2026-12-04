// Problem: ABC334 F - Christmas Present 2
// Judge: AtCoder
// Source URL: https://atcoder.jp/contests/abc334/tasks/abc334_f
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/monotonic-stack-queue/christmaspresent2/
// Template: templates/data-structures/monotonic-deque-min.cpp (sliding-window minimum over earlier DP values).
// Idea: dp[i] = shortest tour that has served children 1..i and is back home. The last trip serves j + 1..i with
// i - K <= j <= i - 1, and costs home(j + 1) + D[i] - D[j + 1] + home(i), where D[i] = the path length 1 -> 2 -> ... -> i.
// So dp[i] = D[i] + home(i) + min over j in [i - K, i - 1] of g[j], g[j] = dp[j] + home(j + 1) - D[j + 1]:
// a minimum over a window that only moves forward, O(N) with a monotonic deque instead of O(N K).
// Convention: children 1..N as in the statement, dp[0] = 0 (nothing served, at home).

#include <cmath>
#include <cstdio>
#include <deque>
#include <utility>
#include <vector>

using namespace std;

int main() {
    int n, k;
    if (scanf("%d %d", &n, &k) != 2) return 0;
    long long sx, sy;
    scanf("%lld %lld", &sx, &sy);
    vector<long long> x(n + 1), y(n + 1);
    for (int i = 1; i <= n; ++i) scanf("%lld %lld", &x[i], &y[i]);
    auto dist = [](long long ax, long long ay, long long bx, long long by) {
        long double dx = (long double)(ax - bx), dy = (long double)(ay - by);
        return sqrtl(dx * dx + dy * dy);
    };
    vector<long double> home(n + 2, 0), D(n + 1, 0), dp(n + 1, 0);
    for (int i = 1; i <= n; ++i) home[i] = dist(sx, sy, x[i], y[i]);
    for (int i = 2; i <= n; ++i) D[i] = D[i - 1] + dist(x[i - 1], y[i - 1], x[i], y[i]);
    auto g = [&](int j) { return dp[j] + home[j + 1] - D[j + 1]; };
    deque<pair<int, long double>> dq;  // (j, g[j]), g increasing from front to back
    for (int i = 1; i <= n; ++i) {
        long double gj = g(i - 1);  // dp[i - 1] is final now
        while (!dq.empty() && dq.back().second >= gj) dq.pop_back();
        dq.emplace_back(i - 1, gj);
        while (dq.front().first < i - k) dq.pop_front();  // j must be at least i - K
        dp[i] = D[i] + home[i] + dq.front().second;
    }
    printf("%.10Lf\n", dp[n]);
    return 0;
}
