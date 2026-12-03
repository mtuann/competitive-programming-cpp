// Checker for CSES School Dance: ./check <in> <sol-out> <brute-out>; exit 0 = accept.
// Accepted when the output is r followed by r pairs "a b" that are potential pairs of the input, no boy and no girl
// used twice, and r is the maximum: the brute force's first number, or (max tests, empty <brute-out>) the checker's own
// maximum matching, found by BFS augmenting paths (not the solution's DFS).
#include <fstream>
#include <iostream>
#include <set>
#include <vector>
using namespace std;

static int max_matching(int n, int m, const vector<vector<int>> &adj) {
    vector<int> ml(n + 1, 0), mr(m + 1, 0);
    int size = 0;
    for (int s = 1; s <= n; ++s) {
        vector<int> par(m + 1, -1), q = {s};  // par[g] = boy that reached girl g
        int end = 0;
        for (size_t h = 0; h < q.size() && !end; ++h)
            for (int g : adj[q[h]]) {
                if (par[g] != -1) continue;
                par[g] = q[h];
                if (!mr[g]) { end = g; break; }
                q.push_back(mr[g]);
            }
        if (!end) continue;
        ++size;
        for (int g = end; g;) {  // flip back to s
            int b = par[g], old = ml[b];
            ml[b] = g, mr[g] = b;
            g = old;
        }
    }
    return size;
}

int main(int argc, char **argv) {
    if (argc < 4) return 2;
    ifstream in(argv[1]), sol(argv[2]), bru(argv[3]);
    int n, m, k;
    in >> n >> m >> k;
    vector<vector<int>> adj(n + 1);
    set<pair<int, int>> pairs;
    for (int i = 0; i < k; ++i) {
        int a, b;
        in >> a >> b;
        adj[a].push_back(b);
        pairs.insert({a, b});
    }
    long long r;
    if (!(sol >> r)) { cout << "rejected: no r\n"; return 1; }
    vector<char> boy(n + 1, 0), girl(m + 1, 0);
    for (long long i = 0; i < r; ++i) {
        long long a, b;
        if (!(sol >> a >> b)) { cout << "rejected: fewer than r pairs\n"; return 1; }
        if (a < 1 || a > n || b < 1 || b > m || !pairs.count({(int)a, (int)b})) { cout << "rejected: " << a << ' ' << b << " is not a potential pair\n"; return 1; }
        if (boy[a] || girl[b]) { cout << "rejected: boy " << a << " or girl " << b << " used twice\n"; return 1; }
        boy[a] = girl[b] = 1;
    }
    string extra;
    if (sol >> extra) { cout << "rejected: extra output\n"; return 1; }
    long long best;
    if (!(bru >> best)) best = max_matching(n, m, adj);
    if (r != best) { cout << "rejected: r = " << r << ", maximum is " << best << "\n"; return 1; }
    return 0;
}
