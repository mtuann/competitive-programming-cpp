// Checker for Library Checker "Rooted Tree Topological Order with Minimum Inversions": any optimal
// permutation is accepted (the official checker does the same).
// Usage: ./check <input> <solution-output> <brute-output>   exit code 0 = accepted.
// Accepts when the permutation contains every vertex once with every parent before its child, the printed X
// equals the X of that permutation, and X equals the brute force's X (skipped when <brute-output> is
// empty, on max tests).
#include <fstream>
#include <iostream>
#include <vector>
using namespace std;

int reject(const char *why) {
    cout << "rejected: " << why << '\n';
    return 1;
}

int main(int argc, char **argv) {
    if (argc < 4) return reject("usage: check <in> <out> <ref>");
    ifstream in(argv[1]), out(argv[2]), ref(argv[3]);
    int n;
    in >> n;
    vector<int> par(n, -1);
    for (int i = 1; i < n; ++i) in >> par[i];
    vector<long long> c(n), d(n);
    for (auto &x : c) in >> x;
    for (auto &x : d) in >> x;
    long long x;
    if (!(out >> x)) return reject("no X");
    vector<char> seen(n, 0);
    long long real = 0, sd = 0;
    for (int i = 0; i < n; ++i) {
        int v;
        if (!(out >> v)) return reject("permutation too short");
        if (v < 0 || v >= n || seen[v]) return reject("not a permutation");
        if (par[v] >= 0 && !seen[par[v]]) return reject("a vertex comes before its parent");
        seen[v] = 1;
        real += c[v] * sd, sd += d[v];
    }
    string extra;
    if (out >> extra) return reject("extra output");
    if (real != x) return reject("X does not match the permutation");
    long long bx;
    if (ref >> bx && bx != x) return reject("X is not the minimum");
    return 0;
}
