// Brute force for UVa 10296: Dijkstra on states (station, set of trails already run) from every start station of a
// trail; the answer is the cheapest way back to the start with every trail used. No parity argument at all.
// Exponential in m: small inputs only (m <= 10).
#include <iostream>
#include <limits>
#include <queue>
#include <tuple>
#include <vector>
using namespace std;

int main() {
    int n, m;
    while (cin >> n && n != 0) {
        cin >> m;
        vector<int> a(m), b(m);
        vector<long long> w(m);
        for (int i = 0; i < m; ++i) cin >> a[i] >> b[i] >> w[i];
        const long long INF = numeric_limits<long long>::max() / 4;
        long long best = INF;
        int full = (1 << m) - 1;
        for (int s = 1; s <= n; ++s) {
            bool touches = false;
            for (int i = 0; i < m; ++i) touches |= (a[i] == s || b[i] == s);
            if (!touches) continue;
            vector<vector<long long>> dist(n + 1, vector<long long>(1 << m, INF));
            priority_queue<tuple<long long, int, int>, vector<tuple<long long, int, int>>, greater<>> pq;
            dist[s][0] = 0;
            pq.push({0, s, 0});
            while (!pq.empty()) {
                auto [dd, v, mask] = pq.top();
                pq.pop();
                if (dd != dist[v][mask]) continue;
                for (int i = 0; i < m; ++i) {
                    int to = a[i] == v ? b[i] : (b[i] == v ? a[i] : -1);
                    if (to < 0) continue;
                    int nm = mask | (1 << i);
                    if (dd + w[i] < dist[to][nm]) dist[to][nm] = dd + w[i], pq.push({dist[to][nm], to, nm});
                }
            }
            best = min(best, dist[s][full]);
        }
        cout << best << '\n';
    }
    return 0;
}
