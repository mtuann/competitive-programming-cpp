// Checker for CSES 1683 Planets and Kingdoms: "You can print any valid solution."
// Usage: ./check <input> <solution-output> <brute-output>   exit code 0 = accepted.
// Accepts when the solution prints k and n labels in 1..k, every label used, and two planets share a label
// exactly when they are in the same strongly connected component. The components are computed here from the
// input with the checker's own iterative Kosaraju (so max tests, where <brute-output> is empty, are checked
// too); the labels may be any renaming of them. When <brute-output> is not empty, its k must agree as well.
#include <fstream>
#include <iostream>
#include <string>
#include <utility>
#include <vector>
using namespace std;

int reject(const string &why) {
    cout << "rejected: " << why << '\n';
    return 1;
}

int main(int argc, char **argv) {
    if (argc < 4) return reject("usage: check <input> <solution-output> <brute-output>");
    ifstream in(argv[1]), sol(argv[2]), brute(argv[3]);
    int n, m;
    in >> n >> m;
    vector<vector<int>> g(n + 1), rg(n + 1);
    for (int i = 0; i < m; ++i) {
        int a, b;
        in >> a >> b;
        g[a].push_back(b);
        rg[b].push_back(a);
    }

    // Kosaraju: finishing order on g, then components on the reversed graph in reverse finishing order.
    vector<int> order, it(n + 1, 0);
    vector<char> seen(n + 1, 0);
    for (int s = 1; s <= n; ++s) {
        if (seen[s]) continue;
        vector<int> st = {s};
        seen[s] = 1;
        while (!st.empty()) {
            int u = st.back();
            if (it[u] < (int)g[u].size()) {
                int v = g[u][it[u]++];
                if (!seen[v]) seen[v] = 1, st.push_back(v);
            } else {
                order.push_back(u);
                st.pop_back();
            }
        }
    }
    vector<int> comp(n + 1, 0);
    int comps = 0;
    for (int i = n - 1; i >= 0; --i) {
        int s = order[i];
        if (comp[s]) continue;
        comp[s] = ++comps;
        vector<int> st = {s};
        while (!st.empty()) {
            int u = st.back();
            st.pop_back();
            for (int v : rg[u])
                if (!comp[v]) comp[v] = comps, st.push_back(v);
        }
    }

    long long k;
    if (!(sol >> k)) return reject("no k");
    long long bk;
    if (brute >> bk && bk != k) return reject("k = " + to_string(k) + ", the brute force says " + to_string(bk));
    if (k != comps) return reject("k = " + to_string(k) + ", there are " + to_string(comps) + " kingdoms");
    vector<int> to(k + 1, 0), from(comps + 1, 0);  // label -> component, component -> label
    for (int v = 1; v <= n; ++v) {
        long long lab;
        if (!(sol >> lab)) return reject("fewer than n labels");
        if (lab < 1 || lab > k) return reject("label out of range at planet " + to_string(v));
        if (!to[lab] && !from[comp[v]]) to[lab] = comp[v], from[comp[v]] = (int)lab;
        if (to[lab] != comp[v] || from[comp[v]] != lab) return reject("planet " + to_string(v) + " is in the wrong kingdom");
    }
    string extra;
    if (sol >> extra) return reject("extra output");
    return 0;
}
