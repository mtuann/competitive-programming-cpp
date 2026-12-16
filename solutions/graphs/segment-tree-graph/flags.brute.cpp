// Brute force for Flags: try all 2^N placements and keep the best smallest gap, O(2^N N log N); for N <= 12.
#include <algorithm>
#include <cstdio>
#include <vector>
using namespace std;

int main() {
    int n;
    scanf("%d", &n);
    vector<int> x(n), y(n);
    for (int i = 0; i < n; ++i) scanf("%d %d", &x[i], &y[i]);
    int best = 0;
    for (int mask = 0; mask < (1 << n); ++mask) {
        vector<int> p(n);
        for (int i = 0; i < n; ++i) p[i] = mask >> i & 1 ? y[i] : x[i];
        sort(p.begin(), p.end());
        int gap = 2000000000;
        for (int i = 0; i + 1 < n; ++i) gap = min(gap, p[i + 1] - p[i]);
        best = max(best, gap);
    }
    printf("%d\n", best);
    return 0;
}
