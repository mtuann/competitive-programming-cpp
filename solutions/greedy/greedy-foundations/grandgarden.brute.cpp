// Brute force for ABC116 C Grand Garden: breadth-first search over height vectors, from all zeros to h,
// one watering (any range [l, r]) per edge, never above the target. Knows nothing about rises.
// Small inputs only (N <= 5, h_i <= 3: at most 4^5 states).
#include <iostream>
#include <map>
#include <queue>
#include <vector>

using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> h(n);
    for (auto &v : h) cin >> v;
    map<vector<int>, int> dist;
    queue<vector<int>> q;
    vector<int> start(n, 0);
    dist[start] = 0;
    q.push(start);
    while (!q.empty()) {
        vector<int> cur = q.front();
        q.pop();
        if (cur == h) {
            cout << dist[cur] << '\n';
            return 0;
        }
        for (int l = 0; l < n; ++l)
            for (int r = l; r < n; ++r) {
                vector<int> nxt = cur;
                bool ok = true;
                for (int i = l; i <= r; ++i)
                    if (++nxt[i] > h[i]) ok = false;
                if (ok && !dist.count(nxt)) {
                    dist[nxt] = dist[cur] + 1;
                    q.push(nxt);
                }
            }
    }
    return 1;  // unreachable: the target is always reachable one flower at a time
}
