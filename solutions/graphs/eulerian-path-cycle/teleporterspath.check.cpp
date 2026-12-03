// Checker for CSES 1693 Teleporters Path. Usage: ./check <in> <sol-out> <brute-out> (brute-out empty on max tests).
// Accepts a route of m + 1 levels from 1 to n that uses every teleporter exactly once; accepts IMPOSSIBLE when
// the brute force says so, or (max tests) when the checker's own test agrees: a wrong in/out balance, or a
// teleporter outside level 1's weakly connected part (union-find).
#include <fstream>
#include <map>
#include <numeric>
#include <string>
#include <utility>
#include <vector>
using namespace std;

vector<int> par;
int find(int x) { return par[x] == x ? x : par[x] = find(par[x]); }

int main(int argc, char **argv) {
    ifstream in(argv[1]), sol(argv[2]), bru(argv[3]);
    int n, m;
    in >> n >> m;
    vector<pair<int, int>> e(m);
    map<pair<int, int>, int> cnt;
    vector<int> bal(n + 1, 0);
    par.resize(n + 1);
    iota(par.begin(), par.end(), 0);
    for (auto &[a, b] : e) {
        in >> a >> b;
        ++cnt[{a, b}];
        ++bal[a], --bal[b];
        par[find(a)] = find(b);
    }
    bool possible = bal[1] == 1 && bal[n] == -1;
    for (int v = 2; v < n; ++v)
        if (bal[v] != 0) possible = false;
    for (auto [a, b] : e)
        if (find(a) != find(1)) possible = false;
    string bfirst;
    if (bru >> bfirst) possible = bfirst != "IMPOSSIBLE";
    string first;
    if (!(sol >> first)) return 1;
    if (first == "IMPOSSIBLE") return possible ? 1 : 0;
    if (!possible) return 1;
    vector<int> route = {stoi(first)};
    int x;
    while (sol >> x) route.push_back(x);
    if ((int)route.size() != m + 1 || route.front() != 1 || route.back() != n) return 1;
    for (int i = 0; i < m; ++i) {
        auto it = cnt.find({route[i], route[i + 1]});
        if (it == cnt.end() || it->second == 0) return 1;
        --it->second;
    }
    return 0;
}
