// Problem: [CTSC2008] River (祭祀 river)
// Judge: Luogu P4298 (special judge)
// Source URL: https://www.luogu.com.cn/problem/P4298
// Topic: Dilworth's theorem: maximum antichain = minimum chain cover = n - maximum matching on the transitive closure;
// the antichain itself from Koenig's minimum vertex cover
// Idea: junctions are vertices of a DAG; two ceremony sites may not reach each other, so a valid choice is an
// antichain of the reachability order. (1) K = n - (maximum matching in the split graph of the closure).
// (2) One maximum antichain: vertices whose left copy is reached and right copy is not reached by alternating paths
// from the unmatched left copies. (3) v is in some maximum antichain exactly when v plus a maximum antichain of the
// vertices incomparable with v has K elements: recompute the width without v and everything comparable to v.
// Vertices are 1..n and read directly. O(n^3 / 64) closure, O(n * (n + C)) per matching (C comparable pairs),
// n + 1 matchings: about n^4 / 2 = 5 * 10^7 steps at n = 100.

#include <bitset>
#include <iostream>
#include <queue>
#include <string>
#include <vector>

using namespace std;

const int MAXN = 512;

vector<bitset<MAXN>> transitive_closure(const vector<vector<int>>& adj) {
    int n = static_cast<int>(adj.size()) - 1;
    vector<bitset<MAXN>> less(n + 1);
    for (int u = 1; u <= n; ++u) {
        for (int v : adj[u]) less[u][v] = 1;
    }
    for (int k = 1; k <= n; ++k) {
        for (int i = 1; i <= n; ++i) {
            if (less[i][k]) less[i] |= less[k];
        }
    }
    return less;
}

struct DilworthResult {
    int width = 0;
    vector<vector<int>> chains;
    vector<int> antichain;
};

bool augment_chain(int u, const vector<vector<int>>& cadj, vector<int>& nxt, vector<int>& prv, vector<int>& seen,
                   int stamp) {
    for (int v : cadj[u]) {
        if (seen[v] == stamp) continue;
        seen[v] = stamp;
        if (prv[v] == 0 || augment_chain(prv[v], cadj, nxt, prv, seen, stamp)) {
            nxt[u] = v;
            prv[v] = u;
            return true;
        }
    }
    return false;
}

DilworthResult dilworth(const vector<bitset<MAXN>>& less) {
    int n = static_cast<int>(less.size()) - 1;
    vector<vector<int>> cadj(n + 1);
    for (int u = 1; u <= n; ++u) {
        for (int v = 1; v <= n; ++v) {
            if (less[u][v]) cadj[u].push_back(v);
        }
    }
    vector<int> nxt(n + 1, 0), prv(n + 1, 0), seen(n + 1, 0);
    int matched = 0;
    for (int u = 1; u <= n; ++u) matched += augment_chain(u, cadj, nxt, prv, seen, u);

    DilworthResult r;
    r.width = n - matched;
    for (int s = 1; s <= n; ++s) {
        if (prv[s] != 0) continue;
        vector<int> chain;
        for (int v = s; v != 0; v = nxt[v]) chain.push_back(v);
        r.chains.push_back(chain);
    }
    vector<char> inL(n + 1, 0), inR(n + 1, 0);
    queue<int> q;
    for (int u = 1; u <= n; ++u) {
        if (nxt[u] == 0) inL[u] = 1, q.push(u);
    }
    while (!q.empty()) {
        int u = q.front();
        q.pop();
        for (int v : cadj[u]) {
            if (inR[v]) continue;
            inR[v] = 1;
            int w = prv[v];
            if (w != 0 && !inL[w]) inL[w] = 1, q.push(w);
        }
    }
    for (int v = 1; v <= n; ++v) {
        if (inL[v] && !inR[v]) r.antichain.push_back(v);
    }
    return r;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    cin >> n >> m;
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < m; ++i) {
        int u, v;
        cin >> u >> v;
        adj[u].push_back(v);
    }
    vector<bitset<MAXN>> less = transitive_closure(adj);
    DilworthResult r = dilworth(less);

    string chosen(n, '0');
    for (int v : r.antichain) chosen[v - 1] = '1';

    string possible(n, '0');
    for (int v = 1; v <= n; ++v) {
        vector<int> keep;  // vertices incomparable with v, renumbered 1..k
        for (int u = 1; u <= n; ++u) {
            if (u != v && !less[u][v] && !less[v][u]) keep.push_back(u);
        }
        int k = static_cast<int>(keep.size());
        vector<bitset<MAXN>> sub(k + 1);
        for (int i = 0; i < k; ++i) {
            for (int j = 0; j < k; ++j) sub[i + 1][j + 1] = less[keep[i]][keep[j]];
        }
        if (1 + dilworth(sub).width == r.width) possible[v - 1] = '1';
    }
    cout << r.width << '\n' << chosen << '\n' << possible << '\n';
    return 0;
}
