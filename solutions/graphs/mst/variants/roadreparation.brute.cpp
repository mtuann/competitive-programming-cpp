// Brute force for CSES 1675 Road Reparation: try every set of n - 1 roads (bitmask), keep those that form a spanning
// tree (no cycle, checked with a naive label merge), take the cheapest. O(2^m * m * n); for m <= 12.
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<int> a(m), b(m);
    vector<long long> c(m);
    for (int i = 0; i < m; ++i) cin >> a[i] >> b[i] >> c[i];
    long long best = -1;
    for (int mask = 0; mask < (1 << m); ++mask) {
        if (__builtin_popcount(mask) != n - 1) continue;
        vector<int> comp(n + 1);
        for (int v = 1; v <= n; ++v) comp[v] = v;
        bool tree = true;
        long long sum = 0;
        for (int i = 0; i < m && tree; ++i) {
            if (!(mask >> i & 1)) continue;
            int x = comp[a[i]], y = comp[b[i]];
            if (x == y) tree = false;  // cycle
            for (int v = 1; v <= n; ++v)
                if (comp[v] == y) comp[v] = x;
            sum += c[i];
        }
        if (tree && (best < 0 || sum < best)) best = sum;
    }
    if (best < 0) cout << "IMPOSSIBLE\n";
    else cout << best << '\n';
    return 0;
}
