// Brute force for ABC314 E Roulettes: value iteration on the Bellman equation itself, without the algebra that
// removes the self-loop. For x = M - 1 down to 0, iterate e <- min over i of C_i + (1 / P_i) * sum of E[next]
// (with E[x] = e for the zero outcomes) from e = 0 until it stops changing. The map is increasing with slope
// at most z_i / P_i < 1, so the iteration climbs to its unique fixed point. Slow when a wheel is almost all
// zeros (rate z / P per round), fine for the small and edge inputs.
#include <algorithm>
#include <cmath>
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
    vector<double> e(m + 1, 0.0);
    for (int x = m - 1; x >= 0; --x) {
        double cur = 0;
        for (int round = 0; round < 10000000; ++round) {
            double best = 1e300;
            for (int i = 0; i < n; ++i) {
                double sum = 0;
                for (int v : s[i]) sum += (v == 0 ? cur : e[min(x + v, m)]);
                best = min(best, cost[i] + sum / s[i].size());
            }
            bool done = fabs(best - cur) <= 1e-13 * max(1.0, best);
            cur = best;
            if (done) break;
        }
        e[x] = cur;
    }
    cout << fixed << setprecision(10) << e[0] << '\n';
    return 0;
}
