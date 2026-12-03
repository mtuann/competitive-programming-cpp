// Brute force for CSES 2194 Minimum Euclidean Distance: every pair, O(n^2), exact in long long.
#include <climits>
#include <cstdio>
#include <vector>
using namespace std;

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<long long> x(n), y(n);
    for (int i = 0; i < n; ++i) scanf("%lld %lld", &x[i], &y[i]);
    long long best = LLONG_MAX;
    for (int i = 0; i < n; ++i)
        for (int j = i + 1; j < n; ++j) {
            long long dx = x[i] - x[j], dy = y[i] - y[j];
            if (dx * dx + dy * dy < best) best = dx * dx + dy * dy;
        }
    printf("%lld\n", best);
    return 0;
}
