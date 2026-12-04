// Brute force for Library Checker "Dynamic Tree Vertex Add Path Sum": adjacency sets, DFS for each path.
// O(N) per query; vertices 0-based as in the input.
#include <cstdio>
#include <set>
#include <vector>
using namespace std;

int main() {
    int n, q;
    scanf("%d %d", &n, &q);
    vector<long long> a(n);
    for (auto& x : a) scanf("%lld", &x);
    vector<set<int>> adj(n);
    for (int i = 0; i + 1 < n; ++i) {
        int u, v;
        scanf("%d %d", &u, &v);
        adj[u].insert(v), adj[v].insert(u);
    }
    vector<int> from(n);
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
            long long x;
            scanf("%d %lld", &p, &x);
            a[p] += x;
        } else {
            int u, v;
            scanf("%d %d", &u, &v);
            from.assign(n, -2);
            vector<int> st{u};
            from[u] = -1;
            while (!st.empty()) {
                int x = st.back();
                st.pop_back();
                for (int y : adj[x])
                    if (from[y] == -2) from[y] = x, st.push_back(y);
            }
            long long s = 0;
            for (int x = v; x != -1; x = from[x]) s += a[x];
            printf("%lld\n", s);
        }
    }
    return 0;
}
