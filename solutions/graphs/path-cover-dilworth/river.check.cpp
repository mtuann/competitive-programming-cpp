// Checker for Luogu P4298 [CTSC2008] River: ./check <in> <sol-out> <brute-out>; exit 0 = accept.
// The judge has a special checker: line 2 is "一种可行的选取方案" (one feasible choice), so any maximum antichain is
// accepted there, while K (line 1) and line 3 are unique.
// Accepted when: line 1 is K, line 2 a 0/1 string of length n with K ones whose junctions pairwise do not reach
// each other, line 3 a 0/1 string of length n, nothing else. K and line 3 are recomputed here from the input
// (so max tests, where <brute-out> is empty, are checked too), independently of the solution: reachability by a
// BFS from every junction, width(S) = |S| - maximum matching (Kuhn) on "u reaches v" inside S, K = width(all),
// and junction v can be chosen exactly when 1 + width(junctions incomparable with v) = K. When <brute-out> is not
// empty, its K and line 3 must agree as well.
#include <fstream>
#include <iostream>
#include <string>
#include <vector>
using namespace std;

int n;
vector<vector<char>> reach;  // reach[u][v]: v is reachable from u by a non-empty path

int reject(const string &why) {
    cout << "rejected: " << why << '\n';
    return 1;
}

bool kuhn(int u, const vector<char> &in, vector<int> &matchR, vector<char> &used) {
    for (int v = 1; v <= n; ++v) {
        if (!in[v] || !reach[u][v] || used[v]) continue;
        used[v] = 1;
        if (!matchR[v] || kuhn(matchR[v], in, matchR, used)) {
            matchR[v] = u;
            return true;
        }
    }
    return false;
}

int width(const vector<char> &in) {
    int size = 0, matched = 0;
    vector<int> matchR(n + 1, 0);
    for (int u = 1; u <= n; ++u) {
        if (!in[u]) continue;
        ++size;
        vector<char> used(n + 1, 0);
        matched += kuhn(u, in, matchR, used);
    }
    return size - matched;
}

int main(int argc, char **argv) {
    if (argc < 4) return reject("usage: check <in> <sol-out> <brute-out>");
    ifstream in(argv[1]), sol(argv[2]), bru(argv[3]);
    int m;
    in >> n >> m;
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < m; ++i) {
        int u, v;
        in >> u >> v;
        adj[u].push_back(v);
    }
    reach.assign(n + 1, vector<char>(n + 1, 0));
    for (int s = 1; s <= n; ++s) {
        vector<int> q(adj[s].begin(), adj[s].end());
        for (int v : q) reach[s][v] = 1;
        for (size_t h = 0; h < q.size(); ++h)
            for (int v : adj[q[h]])
                if (!reach[s][v]) reach[s][v] = 1, q.push_back(v);
    }
    int K = width(vector<char>(n + 1, 1));
    string can(n, '0');
    for (int v = 1; v <= n; ++v) {
        vector<char> inc(n + 1, 0);
        for (int u = 1; u <= n; ++u) inc[u] = u != v && !reach[u][v] && !reach[v][u];
        if (1 + width(inc) == K) can[v - 1] = '1';
    }

    long long k;
    string a, b, extra;
    if (!(sol >> k >> a >> b)) return reject("expected K and two strings");
    if (sol >> extra) return reject("extra output");
    if (k != K) return reject("K = " + to_string(k) + ", the maximum is " + to_string(K));
    if ((int)a.size() != n || (int)b.size() != n) return reject("strings must have length n");
    long long ones = 0;
    for (int v = 0; v < n; ++v) {
        if ((a[v] != '0' && a[v] != '1') || (b[v] != '0' && b[v] != '1')) return reject("not a 0/1 string");
        ones += a[v] == '1';
    }
    if (ones != K) return reject("line 2 has " + to_string(ones) + " ones, K = " + to_string(K));
    for (int u = 1; u <= n; ++u)
        for (int v = 1; v <= n; ++v)
            if (a[u - 1] == '1' && a[v - 1] == '1' && reach[u][v])
                return reject("chosen junction " + to_string(u) + " reaches chosen junction " + to_string(v));
    if (b != can) return reject("line 3 is " + b + ", expected " + can);
    long long bK;
    string ba, bb;
    if (bru >> bK >> ba >> bb) {
        if (bK != K) return reject("the brute force's K differs from the checker's");
        if (bb != can) return reject("the brute force's line 3 differs from the checker's");
    }
    return 0;
}
