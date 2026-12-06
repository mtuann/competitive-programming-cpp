// Brute force for CSES 1688 Company Queries II: mark every boss of a (a included) going up to the root,
// then walk up from b until a marked employee is met. O(depth) per query, O(n q) on a chain; fine for small tests.
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, q;
    cin >> n >> q;
    vector<int> boss(n + 1, 0);
    for (int v = 2; v <= n; ++v) cin >> boss[v];
    vector<int> mark(n + 1, -1);
    for (int i = 0; i < q; ++i) {
        int a, b;
        cin >> a >> b;
        for (int u = a; u != 0; u = boss[u]) mark[u] = i;
        int u = b;
        while (mark[u] != i) u = boss[u];
        cout << u << '\n';
    }
    return 0;
}
