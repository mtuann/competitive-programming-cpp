// Checker for CSES 1684 Giant Pizza: ./check <in> <sol-out> <brute-out>; exit 0 = accept.
// Any assignment is accepted when it has exactly m symbols '+' / '-' and satisfies at least one wish of every family
// member. "IMPOSSIBLE" is accepted only when the formula is unsatisfiable: the checker decides that itself with an
// iterative Tarjan SCC (a different algorithm from the solution's Kosaraju), so max tests (empty <brute-out>) are
// checked too. When <brute-out> is not empty, its verdict must agree.
#include <algorithm>
#include <fstream>
#include <iostream>
#include <string>
#include <vector>
using namespace std;

// Tarjan on literals 0..2m-1 (2t = topping t+1 included, 2t+1 = not included); true if some topping shares an SCC
// with its negation.
static bool unsat(int m, const vector<vector<int>> &g) {
    int N = 2 * m, timer = 0, comps = 0;
    vector<int> tin(N, -1), low(N), comp(N, -1), it(N, 0), stk, call;
    vector<char> on(N, 0);
    for (int s = 0; s < N; ++s) {
        if (tin[s] != -1) continue;
        call.push_back(s);
        tin[s] = low[s] = timer++, stk.push_back(s), on[s] = 1;
        while (!call.empty()) {
            int u = call.back();
            if (it[u] < (int)g[u].size()) {
                int v = g[u][it[u]++];
                if (tin[v] == -1) {
                    tin[v] = low[v] = timer++, stk.push_back(v), on[v] = 1;
                    call.push_back(v);
                } else if (on[v]) low[u] = min(low[u], tin[v]);
            } else {
                call.pop_back();
                if (!call.empty()) low[call.back()] = min(low[call.back()], low[u]);
                if (low[u] == tin[u]) {
                    while (true) {
                        int w = stk.back();
                        stk.pop_back(), on[w] = 0, comp[w] = comps;
                        if (w == u) break;
                    }
                    ++comps;
                }
            }
        }
    }
    for (int t = 0; t < m; ++t)
        if (comp[2 * t] == comp[2 * t + 1]) return true;
    return false;
}

int main(int argc, char **argv) {
    if (argc < 4) return 2;
    ifstream in(argv[1]), sol(argv[2]), bru(argv[3]);
    int n, m;
    in >> n >> m;
    vector<int> x1(n), x2(n);
    vector<bool> g1(n), g2(n);
    vector<vector<int>> g(2 * m);
    for (int i = 0; i < n; ++i) {
        string s1, s2;
        in >> s1 >> x1[i] >> s2 >> x2[i];
        g1[i] = s1 == "+", g2[i] = s2 == "+";
        int p = 2 * (x1[i] - 1) + (g1[i] ? 0 : 1), q = 2 * (x2[i] - 1) + (g2[i] ? 0 : 1);
        g[p ^ 1].push_back(q), g[q ^ 1].push_back(p);
    }
    string first;
    if (!(sol >> first)) { cout << "rejected: empty output\n"; return 1; }
    string bfirst;
    bool haveBrute = static_cast<bool>(bru >> bfirst);
    if (haveBrute && (bfirst == "IMPOSSIBLE") != (first == "IMPOSSIBLE")) { cout << "rejected: verdict differs from brute\n"; return 1; }
    bool imp = unsat(m, g);
    if (first == "IMPOSSIBLE") {
        if (!imp) { cout << "rejected: IMPOSSIBLE but a valid pizza exists\n"; return 1; }
        string extra;
        if (sol >> extra) { cout << "rejected: extra output\n"; return 1; }
        return 0;
    }
    if (imp) { cout << "rejected: printed a pizza but the wishes are unsatisfiable\n"; return 1; }
    vector<bool> take(m + 1);
    for (int t = 1; t <= m; ++t) {
        string s;
        if (t == 1) s = first;
        else if (!(sol >> s)) { cout << "rejected: too few symbols\n"; return 1; }
        if (s != "+" && s != "-") { cout << "rejected: bad symbol at topping " << t << "\n"; return 1; }
        take[t] = s == "+";
    }
    string extra;
    if (sol >> extra) { cout << "rejected: extra output\n"; return 1; }
    for (int i = 0; i < n; ++i)
        if (take[x1[i]] != g1[i] && take[x2[i]] != g2[i]) { cout << "rejected: member " << i + 1 << " has no wish fulfilled\n"; return 1; }
    return 0;
}
