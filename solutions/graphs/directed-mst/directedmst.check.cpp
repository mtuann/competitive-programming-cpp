// Checker for Library Checker "Directed MST": any minimum arborescence is accepted.
// Usage: ./check <input> <solution-output> <brute-output>   exit code 0 = accepted.
// The printed parents must form an arborescence rooted at S using existing edges (p_S = S, every p_v -> v is an
// edge, following parents from any vertex reaches S), its weight (cheapest edge p_v -> v; the graph is simple, so
// it is unique) must equal the printed X, and X must equal the brute force's X when that output is not empty.
#include <fstream>
#include <iostream>
#include <map>
#include <string>
#include <utility>
#include <vector>

using namespace std;

int reject(const char* why) {
    cout << "rejected: " << why << '\n';
    return 1;
}

int main(int argc, char** argv) {
    if (argc < 4) return reject("usage: check <input> <solution-output> <brute-output>");
    ifstream in(argv[1]), sol(argv[2]), brute(argv[3]);
    int n, m, s;
    in >> n >> m >> s;
    map<pair<int, int>, long long> w;
    for (int i = 0; i < m; ++i) {
        int a, b;
        long long c;
        in >> a >> b >> c;
        w[{a, b}] = c;
    }
    long long x;
    if (!(sol >> x)) return reject("empty output");
    vector<int> p(n);
    for (int& v : p)
        if (!(sol >> v)) return reject("fewer than N parents");
    string extra;
    if (sol >> extra) return reject("extra output");
    long long bx;
    if (brute >> bx && bx != x) return reject("X is not the minimum");
    if (p[s] != s) return reject("p_S must be S");
    long long sum = 0;
    for (int v = 0; v < n; ++v) {
        if (v == s) continue;
        if (p[v] < 0 || p[v] >= n) return reject("parent out of range");
        auto it = w.find({p[v], v});
        if (it == w.end()) return reject("p_v -> v is not an edge");
        sum += it->second;
    }
    if (sum != x) return reject("the weights of the parent edges do not add up to X");
    vector<int> state(n, 0);  // 0 new, 1 on the current climb, 2 reaches S
    state[s] = 2;
    for (int v = 0; v < n; ++v) {
        vector<int> climb;
        int y = v;
        while (state[y] == 0) state[y] = 1, climb.push_back(y), y = p[y];
        if (state[y] == 1) return reject("the parents contain a cycle");
        for (int z : climb) state[z] = 2;
    }
    return 0;
}
