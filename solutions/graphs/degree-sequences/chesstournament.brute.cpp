// Brute force for CSES 1697 Chess Tournament: try every set of games (every subset of the n(n-1)/2 pairs) and print the
// first one in which player i plays exactly x_i games, or IMPOSSIBLE. O(2^(n(n-1)/2) * n^2); fine for n <= 6.
#include <iostream>
#include <utility>
#include <vector>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> x(n + 1);
    for (int i = 1; i <= n; ++i) cin >> x[i];
    if (n > 6) return 1;  // not meant for large inputs
    vector<pair<int, int>> pairs;
    for (int u = 1; u <= n; ++u)
        for (int v = u + 1; v <= n; ++v) pairs.push_back({u, v});
    int P = (int)pairs.size();
    for (int mask = 0; mask < (1 << P); ++mask) {
        vector<int> deg(n + 1, 0);
        for (int i = 0; i < P; ++i)
            if (mask >> i & 1) ++deg[pairs[i].first], ++deg[pairs[i].second];
        if (deg != x) continue;
        cout << __builtin_popcount(mask) << '\n';
        for (int i = 0; i < P; ++i)
            if (mask >> i & 1) cout << pairs[i].first << ' ' << pairs[i].second << '\n';
        return 0;
    }
    cout << "IMPOSSIBLE\n";
    return 0;
}
