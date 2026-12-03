// Brute force for CSES 1687 Company Queries I: walk up from x one boss at a time, k times, stopping with -1
// when the director (who has no boss) is passed. O(k) per query; fine for small tests.
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, q;
    cin >> n >> q;
    vector<int> boss(n + 1, 0);  // boss[1] = 0: nobody above the director
    for (int v = 2; v <= n; ++v) cin >> boss[v];
    while (q--) {
        int x, k;
        cin >> x >> k;
        int u = x;
        for (int i = 0; i < k && u != 0; ++i) u = boss[u];
        cout << (u == 0 ? -1 : u) << '\n';
    }
    return 0;
}
