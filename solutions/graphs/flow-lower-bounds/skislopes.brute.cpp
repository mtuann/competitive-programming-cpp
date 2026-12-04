// Brute force for Luogu P4843: by Dilworth's theorem on the edges (edge e comes before edge f when the head of e
// reaches the tail of f), the fewest downhill runs covering every slope equals the largest set of slopes no two of
// which lie on one run. Try every subset of slopes (small inputs only).
#include <cstdio>
#include <vector>
using namespace std;

int main() {
    int n;
    scanf("%d", &n);
    vector<int> eu, ev;
    vector<vector<bool>> reach(n + 1, vector<bool>(n + 1, false));
    for (int i = 1; i <= n; ++i) {
        int k;
        scanf("%d", &k);
        reach[i][i] = true;
        while (k--) {
            int a;
            scanf("%d", &a);
            eu.push_back(i), ev.push_back(a), reach[i][a] = true;
        }
    }
    for (int k = 1; k <= n; ++k)
        for (int i = 1; i <= n; ++i)
            for (int j = 1; j <= n; ++j)
                if (reach[i][k] && reach[k][j]) reach[i][j] = true;
    int m = (int)eu.size(), best = 0;
    for (int mask = 0; mask < (1 << m); ++mask) {
        bool ok = true;
        for (int a = 0; a < m && ok; ++a)
            for (int b = 0; b < m && ok; ++b)
                if (a != b && (mask >> a & 1) && (mask >> b & 1) && reach[ev[a]][eu[b]]) ok = false;
        if (ok) best = max(best, __builtin_popcount(mask));
    }
    printf("%d\n", best);
    return 0;
}
