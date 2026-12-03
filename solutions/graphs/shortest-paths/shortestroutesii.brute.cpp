// Brute force for CSES 1672 Shortest Routes II: for each query, Bellman-Ford from a over the two-way roads
// (n - 1 rounds, both directions), O(q * n * m). Obviously correct; fine for small inputs.
#include <iostream>
#include <tuple>
#include <vector>
using namespace std;

int main() {
    int n, m, q;
    cin >> n >> m >> q;
    vector<tuple<int, int, long long>> e(m);
    for (auto &[a, b, c] : e) cin >> a >> b >> c;
    const long long INF = 4e18;
    while (q--) {
        int s, t;
        cin >> s >> t;
        vector<long long> d(n + 1, INF);
        d[s] = 0;
        for (int round = 1; round < n; ++round)
            for (auto [a, b, c] : e) {
                if (d[a] != INF && d[a] + c < d[b]) d[b] = d[a] + c;
                if (d[b] != INF && d[b] + c < d[a]) d[a] = d[b] + c;
            }
        cout << (d[t] == INF ? -1 : d[t]) << '\n';
    }
    return 0;
}
