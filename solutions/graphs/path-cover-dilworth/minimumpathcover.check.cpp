// Checker for Luogu P2764 Minimum Path Cover: ./check <in> <sol-out> <brute-out>; exit 0 = accept.
// The output is one path per line, then the number of paths. Accepted when: the last line is one number K, there
// are exactly K path lines, every vertex 1..n appears exactly once, consecutive vertices of a path are edges of the
// DAG, and K is the minimum. The minimum is the brute force's last number when <brute-out> is not empty; otherwise
// (max tests) the checker computes it itself with its own matching (augmenting paths by BFS, not the solution's DFS).
#include <fstream>
#include <iostream>
#include <set>
#include <sstream>
#include <string>
#include <utility>
#include <vector>
using namespace std;

static vector<string> lines_of(ifstream &f) {
    vector<string> out;
    string s;
    while (getline(f, s)) {
        if (s.find_first_not_of(" \t\r") != string::npos) out.push_back(s);
    }
    return out;
}

// n - maximum matching (left u -> right v for edges u -> v), augmenting paths found by BFS.
static int min_paths(int n, const vector<vector<int>> &adj) {
    vector<int> matchR(n + 1, 0), matchL(n + 1, 0);
    int matched = 0;
    for (int s = 1; s <= n; ++s) {
        vector<int> parR(n + 1, -1), q = {s};
        vector<char> usedL(n + 1, 0);
        usedL[s] = 1;
        int endR = 0;
        for (size_t h = 0; h < q.size() && !endR; ++h) {
            int u = q[h];
            for (int v : adj[u]) {
                if (parR[v] != -1) continue;
                parR[v] = u;
                if (!matchR[v]) { endR = v; break; }
                if (!usedL[matchR[v]]) usedL[matchR[v]] = 1, q.push_back(matchR[v]);
            }
        }
        if (!endR) continue;
        ++matched;
        for (int v = endR; v;) {  // flip the path back to s
            int u = parR[v], prevV = matchL[u];
            matchL[u] = v, matchR[v] = u;
            v = (u == s) ? 0 : prevV;
        }
    }
    return n - matched;
}

int main(int argc, char **argv) {
    if (argc < 4) return 2;
    ifstream in(argv[1]), sol(argv[2]), bru(argv[3]);
    int n, m;
    in >> n >> m;
    vector<vector<int>> adj(n + 1);
    set<pair<int, int>> edges;
    for (int i = 0; i < m; ++i) {
        int u, v;
        in >> u >> v;
        adj[u].push_back(v);
        edges.insert({u, v});
    }
    vector<string> out = lines_of(sol);
    if (out.empty()) { cout << "rejected: empty output\n"; return 1; }
    long long K;
    {
        istringstream last(out.back());
        string extra;
        if (!(last >> K) || (last >> extra)) { cout << "rejected: the last line must be one number\n"; return 1; }
    }
    if (K != (long long)out.size() - 1) { cout << "rejected: K = " << K << " but " << out.size() - 1 << " path lines\n"; return 1; }
    vector<char> seen(n + 1, 0);
    for (size_t i = 0; i + 1 < out.size(); ++i) {
        istringstream ls(out[i]);
        long long v, prev = 0;
        while (ls >> v) {
            if (v < 1 || v > n || seen[v]) { cout << "rejected: vertex " << v << " out of range or repeated\n"; return 1; }
            seen[v] = 1;
            if (prev && !edges.count({(int)prev, (int)v})) { cout << "rejected: no edge " << prev << " -> " << v << "\n"; return 1; }
            prev = v;
        }
    }
    for (int v = 1; v <= n; ++v)
        if (!seen[v]) { cout << "rejected: vertex " << v << " is not covered\n"; return 1; }
    vector<string> b = lines_of(bru);
    long long best = b.empty() ? min_paths(n, adj) : stoll(b.back());
    if (K != best) { cout << "rejected: K = " << K << ", minimum is " << best << "\n"; return 1; }
    return 0;
}
