// Brute force for VNOJ MINCOST: try every signed flow value x_e in [-d_e, d_e] on every undirected
// edge (positive = from the first listed end to the second), keep the assignments where s sends
// S, f receives S and every other vertex is balanced, and take the cheapest sum c_e * |x_e|.
// Prints only the optimal cost (or -1); the checker validates the solution's flow lines.
// O(prod (2 d_e + 1) * (m + n)): small inputs only.
#include <cstdlib>
#include <iostream>
#include <vector>
using namespace std;

int n, m, s, f;
long long need, best = -1;
vector<int> eu, ev;
vector<long long> ec, ed, x;

void go(int i) {
    if (i == m) {
        vector<long long> net(n + 1, 0);  // out minus in
        long long cost = 0;
        for (int j = 0; j < m; ++j) net[eu[j]] += x[j], net[ev[j]] -= x[j], cost += ec[j] * llabs(x[j]);
        for (int v = 1; v <= n; ++v) {
            long long want = (v == s ? need : 0) - (v == f ? need : 0);
            if (net[v] != want) return;
        }
        if (best < 0 || cost < best) best = cost;
        return;
    }
    for (x[i] = -ed[i]; x[i] <= ed[i]; ++x[i]) go(i + 1);
}

int main() {
    cin >> n >> m >> need >> s >> f;
    eu.resize(m), ev.resize(m), ec.resize(m), ed.resize(m), x.resize(m);
    for (int i = 0; i < m; ++i) cin >> eu[i] >> ev[i] >> ec[i] >> ed[i];
    go(0);
    cout << best << '\n';
    return 0;
}
