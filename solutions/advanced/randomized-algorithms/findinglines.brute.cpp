// Brute force for Finding Lines: every pair of points defines a line; count the points on it exactly.
// O(n^3), for n up to a few dozen. Deterministic, no randomness.
#include <cstdio>
#include <vector>
using namespace std;
using ll = long long;

int main() {
    int n, p;
    if (scanf("%d %d", &n, &p) != 2) return 0;
    vector<ll> x(n), y(n);
    for (int i = 0; i < n; ++i) scanf("%lld %lld", &x[i], &y[i]);
    // need = ceil(n p / 100): the smallest k with 100 k >= n p
    int need = 0;
    while (100LL * need < (ll)n * p) ++need;
    int best = n >= 1 ? 1 : 0;                           // a single point lies on a line
    for (int i = 0; i < n; ++i)
        for (int j = i + 1; j < n; ++j) {
            int cnt = 0;
            for (int k = 0; k < n; ++k)
                if ((x[j] - x[i]) * (y[k] - y[i]) == (y[j] - y[i]) * (x[k] - x[i])) ++cnt;
            if (cnt > best) best = cnt;
        }
    puts(best >= need ? "possible" : "impossible");
    return 0;
}
