// Checker for CSES Police Chase (any minimum set of streets is accepted).
// Usage: ./check <in> <sol-out> <brute-out>; exit 0 = accepted. <brute-out> may be empty (max tests).
// Accepts when: the first number k is the minimum (from the brute force when given, and always equal to a unit-
// capacity max flow computed here by simple DFS augmentation, independent of the solution's Dinic); exactly k
// streets follow, each one of the input streets (in either order), no street twice; and after closing them there is
// no route from 1 to n.
#include <algorithm>
#include <fstream>
#include <iostream>
#include <set>
#include <utility>
#include <vector>
using namespace std;

int n, m;
vector<vector<pair<int, int>>> adj;  // (to, arc id)
vector<int> cap;
vector<int> seen;
int stamp = 0;

bool augment(int u) {
    if (u == n) return true;
    seen[u] = stamp;
    for (auto [v, id] : adj[u])
        if (cap[id] > 0 && seen[v] != stamp && augment(v)) {
            --cap[id], ++cap[id ^ 1];
            return true;
        }
    return false;
}

int main(int argc, char **argv) {
    if (argc < 4) return 2;
    ifstream in(argv[1]), out(argv[2]), ans(argv[3]);
    in >> n >> m;
    vector<pair<int, int>> st(m);
    set<pair<int, int>> exists;
    adj.assign(n + 1, {});
    for (auto &[a, b] : st) {
        in >> a >> b;
        exists.insert({min(a, b), max(a, b)});
        // an undirected unit edge: arc a->b (id e) and b->a (id e^1), each the other's reverse
        int id = (int)cap.size();
        adj[a].push_back({b, id});
        adj[b].push_back({a, id + 1});
        cap.push_back(1), cap.push_back(1);
    }
    seen.assign(n + 1, 0);
    int flow = 0;
    while (true) {
        ++stamp;
        if (!augment(1)) break;
        ++flow;
    }
    long long k;
    if (!(out >> k)) { cerr << "no k\n"; return 1; }
    if (k != flow) { cerr << "k = " << k << ", minimum is " << flow << "\n"; return 1; }
    long long kb;
    if (ans >> kb && kb != k) { cerr << "k = " << k << ", brute force says " << kb << "\n"; return 1; }
    set<pair<int, int>> closed;
    for (long long i = 0; i < k; ++i) {
        int a, b;
        if (!(out >> a >> b)) { cerr << "too few streets\n"; return 1; }
        pair<int, int> e{min(a, b), max(a, b)};
        if (!exists.count(e)) { cerr << "street " << a << ' ' << b << " does not exist\n"; return 1; }
        if (!closed.insert(e).second) { cerr << "street " << a << ' ' << b << " twice\n"; return 1; }
    }
    int extra;
    if (out >> extra) { cerr << "extra output\n"; return 1; }
    vector<vector<int>> g(n + 1);
    for (auto [a, b] : st)
        if (!closed.count({min(a, b), max(a, b)})) g[a].push_back(b), g[b].push_back(a);
    vector<int> vis(n + 1, 0), stk = {1};
    vis[1] = 1;
    while (!stk.empty()) {
        int u = stk.back();
        stk.pop_back();
        for (int v : g[u])
            if (!vis[v]) vis[v] = 1, stk.push_back(v);
    }
    if (vis[n]) { cerr << "1 and n are still connected\n"; return 1; }
    return 0;
}
