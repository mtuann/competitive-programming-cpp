// Brute force for Luogu P4897: for each query (u, v), the minimum over every vertex set S with u in S and v not in S
// of the total cost of the edges leaving S. O(2^(n+1) * m) per query: small inputs (n + 1 <= 10).
#include <climits>
#include <cstdio>
#include <vector>
using namespace std;

int main() {
    int n, m;
    scanf("%d %d", &n, &m);
    int N = n + 1;
    vector<int> a(m), b(m);
    vector<long long> w(m);
    for (int i = 0; i < m; ++i) scanf("%d %d %lld", &a[i], &b[i], &w[i]);
    vector<long long> cut(1 << N, 0);
    for (int mask = 0; mask < (1 << N); ++mask)
        for (int i = 0; i < m; ++i)
            if ((mask >> a[i] & 1) != (mask >> b[i] & 1)) cut[mask] += w[i];
    int q;
    scanf("%d", &q);
    while (q--) {
        int u, v;
        scanf("%d %d", &u, &v);
        long long best = LLONG_MAX;
        for (int mask = 0; mask < (1 << N); ++mask)
            if ((mask >> u & 1) && !(mask >> v & 1) && cut[mask] < best) best = cut[mask];
        printf("%lld\n", best);
    }
}
