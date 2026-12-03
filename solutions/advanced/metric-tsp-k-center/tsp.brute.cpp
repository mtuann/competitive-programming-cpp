// Brute force for Kattis Travelling Salesperson 2D on small inputs: Held-Karp bitmask DP over exact Euclidean
// distances, O(2^N N^2), prints an optimal tour starting at 0. Only for N <= 12 (the generator's small and edge
// cases); the checker uses its length as OPT.
#include <cmath>
#include <cstdio>
#include <vector>
using namespace std;

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<double> x(n), y(n);
    for (int i = 0; i < n; ++i) scanf("%lf %lf", &x[i], &y[i]);
    if (n == 1) { puts("0"); return 0; }
    auto d = [&](int i, int j) { return hypot(x[i] - x[j], y[i] - y[j]); };
    const double INF = 1e18;
    vector<vector<double>> f(1 << n, vector<double>(n, INF));
    vector<vector<int>> from(1 << n, vector<int>(n, -1));
    f[1][0] = 0;
    for (int m = 1; m < (1 << n); m += 2)
        for (int v = 0; v < n; ++v)
            if (f[m][v] < INF)
                for (int w = 0; w < n; ++w)
                    if (!(m >> w & 1) && f[m][v] + d(v, w) < f[m | 1 << w][w]) f[m | 1 << w][w] = f[m][v] + d(v, w), from[m | 1 << w][w] = v;
    int full = (1 << n) - 1, last = 1;
    for (int v = 1; v < n; ++v)
        if (f[full][v] + d(v, 0) < f[full][last] + d(last, 0)) last = v;
    vector<int> tour;
    for (int m = full, v = last; v >= 0;) {
        tour.push_back(v);
        int p = from[m][v];
        m ^= 1 << v, v = p;
    }
    for (int i = (int)tour.size() - 1; i >= 0; --i) printf("%d\n", tour[i]);
    return 0;
}
