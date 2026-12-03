// Brute force for CSES 1671 Shortest Routes I: Bellman-Ford, n - 1 rounds over every flight, O(n * m).
// Obviously correct for weights >= 1 (shortest routes are simple, so at most n - 1 flights); fine for small inputs.
#include <iostream>
#include <tuple>
#include <vector>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<tuple<int, int, long long>> e(m);
    for (auto &[a, b, c] : e) cin >> a >> b >> c;
    const long long INF = 4e18;
    vector<long long> d(n + 1, INF);
    d[1] = 0;
    for (int round = 1; round < n; ++round)
        for (auto [a, b, c] : e)
            if (d[a] != INF && d[a] + c < d[b]) d[b] = d[a] + c;
    for (int v = 1; v <= n; ++v) cout << d[v] << (v < n ? ' ' : '\n');
    return 0;
}
