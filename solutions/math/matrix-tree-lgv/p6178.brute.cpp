// Brute force for Luogu P6178: try every set of n - 1 edges (m <= 20) and check the tree directly.
#include <cstdio>
#include <numeric>
#include <vector>

using namespace std;

int main() {
    int n, m, t;
    if (scanf("%d %d %d", &n, &m, &t) != 3) return 0;
    vector<int> eu(m), ev(m);
    vector<long long> ew(m);
    for (int i = 0; i < m; ++i) scanf("%d %d %lld", &eu[i], &ev[i], &ew[i]);
    const long long MOD = 1000000007LL;
    long long total = 0;
    for (int mask = 0; mask < (1 << m); ++mask) {
        if (__builtin_popcount(mask) != n - 1) continue;
        bool ok = true;
        vector<int> dsu(n + 1), parent(n + 1, 0), indeg(n + 1, 0);
        iota(dsu.begin(), dsu.end(), 0);
        for (int i = 0; i < m && ok; ++i) {
            if (!(mask >> i & 1)) continue;
            if (eu[i] == ev[i]) { ok = false; break; }
            if (t == 0) {
                int a = eu[i], b = ev[i];
                while (dsu[a] != a) a = dsu[a];
                while (dsu[b] != b) b = dsu[b];
                if (a == b) ok = false;
                else dsu[a] = b;
            } else {
                ++indeg[ev[i]];
                parent[ev[i]] = eu[i];
            }
        }
        if (ok && t == 1) {
            for (int v = 1; v <= n && ok; ++v) ok = indeg[v] == (v == 1 ? 0 : 1);
            for (int v = 2; v <= n && ok; ++v) {  // following parents must reach the root 1
                int x = v, steps = 0;
                while (x != 1 && steps <= n) x = parent[x], ++steps;
                ok = x == 1;
            }
        }
        if (!ok) continue;
        long long prod = 1;
        for (int i = 0; i < m; ++i)
            if (mask >> i & 1) prod = prod * (ew[i] % MOD) % MOD;
        total = (total + prod) % MOD;
    }
    printf("%lld\n", total);
    return 0;
}
