// Problem: Coding Company (CSES 1665)
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1665
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/dp/open-groups-dp/codingcompany/
// Divide n coders (skills t_i) into teams; the penalty of a team is max - min; count the divisions with total
// penalty <= x, modulo 1e9+7. Limits: n <= 100, x <= 5000, 0 <= t_i <= 100.
// Sort the skills. f[j][c] = ways after the first i coders with j teams still open and penalty c paid so far,
// where every open team pays the gap t[i] - t[i-1] before coder i arrives (max - min = sum of the gaps it spans).
// Complexity: O(n^2 * x) = 5 * 10^7 steps, O(n * x) memory.
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/dp/open-groups-dp/
#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

const long long MOD = 1000000007;

int main() {
    int n, x;
    cin >> n >> x;
    vector<int> t(n);
    for (int &v : t) cin >> v;
    sort(t.begin(), t.end());

    vector<vector<long long>> f(n + 2, vector<long long>(x + 1, 0)), g = f;
    f[0][0] = 1;
    for (int i = 0; i < n; ++i) {
        int gap = i ? t[i] - t[i - 1] : 0;
        for (auto &row : g) fill(row.begin(), row.end(), 0);
        for (int j = 0; j <= i; ++j)
            for (int c = 0; c <= x; ++c) {
                if (!f[j][c]) continue;
                long long nc = c + 1LL * gap * j;   // each of the j open teams pays the gap
                if (nc > x) continue;
                long long v = f[j][c];
                g[j][nc] = (g[j][nc] + v * (j + 1)) % MOD;            // alone, or join a team that stays open
                g[j + 1][nc] = (g[j + 1][nc] + v) % MOD;              // start a team
                if (j) g[j - 1][nc] = (g[j - 1][nc] + v * j) % MOD;   // join a team and close it
            }
        swap(f, g);
    }
    long long ans = 0;
    for (int c = 0; c <= x; ++c) ans += f[0][c];
    cout << ans % MOD << '\n';
    return 0;
}
