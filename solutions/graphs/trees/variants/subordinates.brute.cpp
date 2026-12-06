// Brute force for CSES 1674 Subordinates: every employee walks up its chain of bosses
// and adds 1 to each of them. O(sum of depths) = O(n^2) on a chain; fine for small tests.
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> boss(n + 1, 0);
    for (int i = 2; i <= n; ++i) cin >> boss[i];
    vector<long long> cnt(n + 1, 0);
    for (int v = 2; v <= n; ++v)
        for (int u = boss[v]; u != 0; u = boss[u]) ++cnt[u];
    for (int u = 1; u <= n; ++u) cout << cnt[u] << (u < n ? ' ' : '\n');
    return 0;
}
