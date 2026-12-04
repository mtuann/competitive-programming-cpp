// Brute force for Luogu P3264: try every subset of the channels (m <= 18); a subset is feasible if, in its DSU,
// every two important stations with the same frequency are in one component. Prints the cheapest feasible cost.
#include <climits>
#include <cstdio>
#include <numeric>
#include <vector>
using namespace std;

int main() {
    int n, m, p;
    if (scanf("%d %d %d", &n, &m, &p) != 3) return 0;
    vector<int> u(m), v(m), w(m), c(p), d(p);
    for (int i = 0; i < m; ++i) scanf("%d %d %d", &u[i], &v[i], &w[i]);
    for (int i = 0; i < p; ++i) scanf("%d %d", &c[i], &d[i]);
    long long best = LLONG_MAX;
    vector<int> par(n + 1);
    for (int mask = 0; mask < 1 << m; ++mask) {
        iota(par.begin(), par.end(), 0);
        auto find = [&](int x) { while (par[x] != x) x = par[x] = par[par[x]]; return x; };
        long long cost = 0;
        for (int i = 0; i < m; ++i)
            if (mask >> i & 1) cost += w[i], par[find(u[i])] = find(v[i]);
        bool ok = true;
        for (int i = 0; i < p && ok; ++i)
            for (int j = 0; j < p && ok; ++j)
                if (c[i] == c[j] && find(d[i]) != find(d[j])) ok = false;
        if (ok && cost < best) best = cost;
    }
    printf("%lld\n", best);
    return 0;
}
