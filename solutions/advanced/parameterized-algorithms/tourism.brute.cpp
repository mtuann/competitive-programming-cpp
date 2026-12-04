// Brute force for Codeforces 1310D Tourism: every closed walk of k routes from city 1 (n^(k-1) walks; small n
// and k only); a walk is valid iff the undirected graph of its routes is bipartite (BFS 2-coloring).
#include <algorithm>
#include <climits>
#include <cstdio>
#include <vector>
using namespace std;

int n, k;
vector<vector<long long>> c;
vector<int> walk;
long long best = LLONG_MAX;

bool bipartite() {
    vector<vector<int>> g(n + 1);
    for (int i = 0; i < k; ++i) g[walk[i]].push_back(walk[i + 1]), g[walk[i + 1]].push_back(walk[i]);
    vector<int> col(n + 1, -1);
    for (int s = 1; s <= n; ++s) {
        if (col[s] != -1 || g[s].empty()) continue;
        col[s] = 0;
        vector<int> q = {s};
        for (size_t h = 0; h < q.size(); ++h)
            for (int w : g[q[h]]) {
                if (col[w] == -1) col[w] = col[q[h]] ^ 1, q.push_back(w);
                else if (col[w] == col[q[h]]) return false;
            }
    }
    return true;
}
void go(int pos, long long cost) {  // positions 1..k-1 are free, walk[0] = walk[k] = 1
    if (pos == k) {
        walk[k] = 1;
        if (walk[k - 1] != 1 && bipartite()) best = min(best, cost + c[walk[k - 1]][1]);
        return;
    }
    for (int v = 1; v <= n; ++v)
        if (v != walk[pos - 1]) walk[pos] = v, go(pos + 1, cost + c[walk[pos - 1]][v]);
}

int main() {
    scanf("%d %d", &n, &k);
    c.assign(n + 1, vector<long long>(n + 1));
    for (int i = 1; i <= n; ++i)
        for (int j = 1; j <= n; ++j) scanf("%lld", &c[i][j]);
    walk.assign(k + 1, 0);
    walk[0] = 1;
    go(1, 0);
    printf("%lld\n", best);
    return 0;
}
