// Problem: Roulettes (ABC314 E)
// Judge: AtCoder
// Source URL: https://atcoder.jp/contests/abc314/tasks/abc314_e
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/dp/expected-value-dp/roulettes/
// Idea: E[x] = minimum expected payment with x points (x = M means done, E[M] = 0). Every play adds a non-negative
//       number of points, so the states form a DAG plus self-loops (the zero outcomes). For wheel i with z_i zero
//       outcomes, E[x] = C_i + (z_i E[x] + sum of E[x + S] over S > 0) / P_i; move the z_i term to the left:
//       E_i(x) = (C_i P_i + sum over S > 0 of E[min(x + S, M)]) / (P_i - z_i), and E[x] = min over i of E_i(x).
//       O(M * sum of P_i) time, O(M) memory.

#include <algorithm>
#include <iomanip>
#include <iostream>
#include <vector>

using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<long long> cost(n);
    vector<vector<int>> s(n);
    for (int i = 0; i < n; ++i) {
        int p;
        cin >> cost[i] >> p;
        s[i].resize(p);
        for (int& v : s[i]) cin >> v;
    }

    vector<double> e(m + 1, 0.0);  // e[m] = 0: already at least M points
    for (int x = m - 1; x >= 0; --x) {
        double best = 1e300;
        for (int i = 0; i < n; ++i) {
            int p = s[i].size(), zeros = 0;
            double sum = 0;  // sum of E over the outcomes that move forward
            for (int v : s[i]) {
                if (v == 0) ++zeros;
                else sum += e[min(x + v, m)];
            }
            // p - zeros >= 1: every wheel has a positive outcome
            best = min(best, (double)(cost[i] * p + sum) / (p - zeros));
        }
        e[x] = best;
    }
    cout << fixed << setprecision(10) << e[0] << '\n';
    return 0;
}
