// Brute force for Luogu P3690: the forest as adjacency sets; a path is found by DFS. O(n) per operation.
#include <cstdio>
#include <set>
#include <vector>
using namespace std;

int n, m;
vector<set<int>> adj;
vector<int> a, from;

bool find_path(int x, int y) {  // fills from[] with DFS parents from x; true if y is reached
    from.assign(n + 1, -1);
    vector<int> st{x};
    from[x] = 0;
    while (!st.empty()) {
        int u = st.back();
        st.pop_back();
        for (int v : adj[u])
            if (from[v] == -1) from[v] = u, st.push_back(v);
    }
    return from[y] != -1;
}

int main() {
    scanf("%d %d", &n, &m);
    adj.assign(n + 1, {});
    a.assign(n + 1, 0);
    for (int i = 1; i <= n; ++i) scanf("%d", &a[i]);
    while (m--) {
        int op, x, y;
        scanf("%d %d %d", &op, &x, &y);
        if (op == 0) {
            find_path(x, y);  // guaranteed connected
            int s = 0;
            for (int v = y; v; v = from[v]) s ^= a[v];
            printf("%d\n", s);
        } else if (op == 1) {
            if (!find_path(x, y)) adj[x].insert(y), adj[y].insert(x);
        } else if (op == 2) {
            adj[x].erase(y), adj[y].erase(x);
        } else {
            a[x] = y;
        }
    }
    return 0;
}
