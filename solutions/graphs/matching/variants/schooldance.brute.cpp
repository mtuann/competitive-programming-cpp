// Brute force for CSES School Dance: every way to give boys 1..n a girl or nobody (girls distinct), n, m <= 8.
// DP over the boys with a bitmask of the girls already taken; prints the maximum and one matching that reaches it.
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, m, k;
    cin >> n >> m >> k;
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < k; ++i) {
        int a, b;
        cin >> a >> b;
        adj[a].push_back(b);
    }
    // best[u][mask] = most pairs among boys u..n when the girls in mask are taken
    vector<vector<int>> best(n + 2, vector<int>(1 << m, 0));
    for (int u = n; u >= 1; --u)
        for (int mask = 0; mask < (1 << m); ++mask) {
            int b = best[u + 1][mask];
            for (int g : adj[u])
                if (!(mask >> (g - 1) & 1)) b = max(b, 1 + best[u + 1][mask | 1 << (g - 1)]);
            best[u][mask] = b;
        }
    cout << best[1][0] << '\n';
    int mask = 0;
    for (int u = 1; u <= n; ++u) {
        if (best[u][mask] == best[u + 1][mask]) continue;
        for (int g : adj[u])
            if (!(mask >> (g - 1) & 1) && best[u][mask] == 1 + best[u + 1][mask | 1 << (g - 1)]) {
                cout << u << ' ' << g << '\n';
                mask |= 1 << (g - 1);
                break;
            }
    }
    return 0;
}
