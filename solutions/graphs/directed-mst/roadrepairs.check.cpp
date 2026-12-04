// Checker for Codeforces 240E Road Repairs: any minimum set of roads to repair is accepted.
// Usage: ./check <input> <solution-output> <brute-output>   exit code 0 = accepted.
// "-1" must agree with the brute force (or, without one, with a BFS over every road). Otherwise the k printed road
// numbers must be distinct, valid and in need of repair, every city must be reachable from 1 over the good roads
// plus these, and k must equal the brute force's k when that output is not empty. k = 0 is a single line.
#include <fstream>
#include <iostream>
#include <string>
#include <vector>

using namespace std;

int reject(const char* why) {
    cout << "rejected: " << why << '\n';
    return 1;
}

bool all_reached(int n, const vector<vector<int>>& adj) {
    vector<int> seen(n + 1, 0), q{1};
    seen[1] = 1;
    for (size_t h = 0; h < q.size(); ++h)
        for (int y : adj[q[h]])
            if (!seen[y]) seen[y] = 1, q.push_back(y);
    return (int)q.size() == n;
}

int main(int argc, char** argv) {
    if (argc < 4) return reject("usage: check <input> <solution-output> <brute-output>");
    ifstream in(argv[1]), sol(argv[2]), brute(argv[3]);
    int n, m;
    in >> n >> m;
    vector<int> a(m + 1), b(m + 1), c(m + 1);
    for (int i = 1; i <= m; ++i) in >> a[i] >> b[i] >> c[i];
    long long k;
    if (!(sol >> k)) return reject("empty output");
    long long bk;
    bool hasBrute = static_cast<bool>(brute >> bk);
    if (k == -1) {
        if (hasBrute && bk != -1) return reject("a solution exists but -1 was printed");
        vector<vector<int>> adj(n + 1);
        for (int i = 1; i <= m; ++i) adj[a[i]].push_back(b[i]);
        if (!hasBrute && all_reached(n, adj)) return reject("every city is reachable but -1 was printed");
        string extra;
        if (sol >> extra) return reject("extra output");
        return 0;
    }
    if (hasBrute && bk == -1) return reject("printed a set, but no set exists");
    if (hasBrute && k != bk) return reject("not the minimum number of repairs");
    if (k < 0 || k > m) return reject("k out of range");
    vector<vector<int>> adj(n + 1);
    for (int i = 1; i <= m; ++i)
        if (!c[i]) adj[a[i]].push_back(b[i]);
    vector<int> used(m + 1, 0);
    for (long long j = 0; j < k; ++j) {
        int id;
        if (!(sol >> id)) return reject("fewer than k road numbers");
        if (id < 1 || id > m) return reject("road number out of range");
        if (used[id]++) return reject("a road is listed twice");
        if (!c[id]) return reject("a listed road does not need repairing");
        adj[a[id]].push_back(b[id]);
    }
    string extra;
    if (sol >> extra) return reject("extra output");
    if (!all_reached(n, adj)) return reject("some city is not reachable after the repairs");
    return 0;
}
