// Brute force for Library Checker "Dynamic Tree Vertex Set Path Composite": adjacency sets, DFS for the path,
// apply the functions from u to v one by one. O(N) per query.
#include <cstdio>
#include <set>
#include <vector>
using namespace std;
const long long MOD = 998244353;

int main() {
    int n, q;
    scanf("%d %d", &n, &q);
    vector<long long> a(n), b(n);
    for (int i = 0; i < n; ++i) scanf("%lld %lld", &a[i], &b[i]);
    vector<set<int>> adj(n);
    for (int i = 0; i + 1 < n; ++i) {
        int u, v;
        scanf("%d %d", &u, &v);
        adj[u].insert(v), adj[v].insert(u);
    }
    while (q--) {
        int t;
        scanf("%d", &t);
        if (t == 0) {
            int u, v, w, x;
            scanf("%d %d %d %d", &u, &v, &w, &x);
            adj[u].erase(v), adj[v].erase(u);
            adj[w].insert(x), adj[x].insert(w);
        } else if (t == 1) {
            int p;
            scanf("%d", &p);
            scanf("%lld %lld", &a[p], &b[p]);
        } else {
            int u, v;
            long long x;
            scanf("%d %d %lld", &u, &v, &x);
            vector<int> from(n, -2), st{v};  // search from v so that walking back from u lists u first
            from[v] = -1;
            while (!st.empty()) {
                int y = st.back();
                st.pop_back();
                for (int z : adj[y])
                    if (from[z] == -2) from[z] = y, st.push_back(z);
            }
            for (int y = u; y != -1; y = from[y]) x = (a[y] * x + b[y]) % MOD;
            printf("%lld\n", x);
        }
    }
    return 0;
}
