// Brute force for Codeforces 291D Parallel Programming: a different construction, checked against the
// definition while it is built. Every step simulates the processors on the current values a[] and lets each
// processor v pick, among ALL cells, one with the largest value that does not overshoot: a[v] + a[c] <= n - v
// (1-based; ties go to the smallest cell number). O(n k log n) with a sorted copy of the values per step.
// Exits non-zero if it fails to reach a[v] = n - v.
#include <algorithm>
#include <cstdio>
#include <utility>
#include <vector>
using namespace std;

int main() {
    int n, k;
    if (scanf("%d %d", &n, &k) != 2) return 0;
    vector<long long> a(n + 1, 1);
    a[n] = 0;
    for (int step = 0; step < k; ++step) {
        vector<pair<long long, int>> byval;  // (value, -cell): the largest value, then the smallest cell
        for (int u = 1; u <= n; ++u) byval.push_back({a[u], -u});
        sort(byval.begin(), byval.end());
        vector<int> c(n + 1);
        for (int v = 1; v <= n; ++v) {
            long long room = (n - v) - a[v];
            // last pair with value <= room; a[n] = 0 <= room always exists
            auto it = upper_bound(byval.begin(), byval.end(), make_pair(room, 0));
            --it;
            c[v] = -it->second;
        }
        vector<long long> b(n + 1);
        for (int v = 1; v <= n; ++v) b[v] = a[v] + a[c[v]];
        a = b;
        for (int v = 1; v <= n; ++v) printf("%d%c", c[v], v < n ? ' ' : '\n');
    }
    for (int v = 1; v <= n; ++v)
        if (a[v] != n - v) return 1;
    return 0;
}
