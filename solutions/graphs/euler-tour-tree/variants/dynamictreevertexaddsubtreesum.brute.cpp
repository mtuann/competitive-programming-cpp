// Brute force for Library Checker "Dynamic Tree Vertex Add Subtree Sum": adjacency sets; for "2 v p" a DFS from v
// that never enters p. O(N) per query; vertices 0-based as in the input.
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
    vector<char> seen(n);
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
            int v, p;
            scanf("%d %d", &v, &p);
            seen.assign(n, 0);
            seen[v] = seen[p] = 1;
            vector<int> st{v};
            long long s = 0;
            while (!st.empty()) {
                int x = st.back();
                st.pop_back();
                s += a[x];
                for (int y : adj[x])
                    if (!seen[y]) seen[y] = 1, st.push_back(y);
            }
            printf("%lld\n", s);
        }
    }
    return 0;
}
