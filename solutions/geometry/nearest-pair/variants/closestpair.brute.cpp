// Brute force for AOJ CGL_5_A Closest Pair: every pair in long double, O(n^2).
#include <cmath>
#include <cstdio>
#include <vector>
using namespace std;

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<long double> x(n), y(n);
    for (int i = 0; i < n; ++i) scanf("%Lf %Lf", &x[i], &y[i]);
    long double best = 1e30L;
    for (int i = 0; i < n; ++i)
        for (int j = i + 1; j < n; ++j) best = fminl(best, hypotl(x[i] - x[j], y[i] - y[j]));
    printf("%.10Lf\n", best);
    return 0;
}
