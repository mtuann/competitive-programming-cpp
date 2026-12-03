// Checker for Luogu P4298 [CTSC2008] River: ./check <in> <sol-out> <brute-out>; exit 0 = accept.
// Line 1 is K, line 2 a 0/1 string of length n with K ones whose junctions pairwise do not reach each other (any
// such string is accepted), line 3 a 0/1 string of length n. With a brute-force output, K and line 3 must equal
// the brute force's (line 3 is unique); for max tests (empty <brute-out>) the format, the antichain property and
// "line 3 has a 1 at every chosen junction of line 2" are checked.
#include <fstream>
#include <iostream>
#include <string>
#include <vector>
using namespace std;

int main(int argc, char **argv) {
    if (argc < 4) return 2;
    ifstream in(argv[1]), sol(argv[2]), bru(argv[3]);
    int n, m;
    in >> n >> m;
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < m; ++i) {
        int u, v;
        in >> u >> v;
        adj[u].push_back(v);
    }
    long long K;
    string a, b, extra;
    if (!(sol >> K >> a >> b)) { cerr << "expected K and two strings\n"; return 1; }
    if (sol >> extra) { cerr << "extra output\n"; return 1; }
    if ((int)a.size() != n || (int)b.size() != n) { cerr << "strings must have length n\n"; return 1; }
    long long ones = 0;
    for (int v = 0; v < n; ++v) {
        if ((a[v] != '0' && a[v] != '1') || (b[v] != '0' && b[v] != '1')) { cerr << "not a 0/1 string\n"; return 1; }
        ones += a[v] == '1';
        if (a[v] == '1' && b[v] != '1') { cerr << "junction " << v + 1 << " is chosen but marked impossible\n"; return 1; }
    }
    if (ones != K) { cerr << "line 2 has " << ones << " ones, K = " << K << "\n"; return 1; }
    for (int s = 1; s <= n; ++s) {  // no chosen junction reaches another chosen one
        if (a[s - 1] != '1') continue;
        vector<char> vis(n + 1, 0);
        vector<int> st(adj[s].begin(), adj[s].end());
        while (!st.empty()) {
            int u = st.back();
            st.pop_back();
            if (vis[u]) continue;
            vis[u] = 1;
            if (a[u - 1] == '1') { cerr << "chosen " << s << " reaches chosen " << u << "\n"; return 1; }
            for (int v : adj[u]) st.push_back(v);
        }
    }
    long long bK;
    string ba, bb;
    if (bru >> bK >> ba >> bb) {
        if (bK != K) { cerr << "K = " << K << ", expected " << bK << "\n"; return 1; }
        if (bb != b) { cerr << "line 3 differs: " << b << " vs " << bb << "\n"; return 1; }
    }
    return 0;
}
