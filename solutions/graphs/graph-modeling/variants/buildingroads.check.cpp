// Checker for CSES 1666 Building Roads: any minimum set of new roads is accepted.
// Usage: ./check <input> <solution-output> <brute-output>   exit code 0 = accepted.
// Accepts when k equals the brute force's k (the minimum, number of components - 1; recomputed here
// with a union-find when <brute-output> is empty), every new road joins two cities in 1..n, and
// after adding the old and new roads every city is connected (checked with a union-find).
#include <fstream>
#include <iostream>
#include <numeric>
#include <string>
#include <vector>
using namespace std;

int reject(const char *why) {
    cout << "rejected: " << why << '\n';
    return 1;
}

vector<int> root;
int find(int v) {
    while (root[v] != v) v = root[v] = root[root[v]];
    return v;
}
bool unite(int a, int b) {
    a = find(a), b = find(b);
    if (a == b) return false;
    root[a] = b;
    return true;
}

int main(int argc, char **argv) {
    if (argc < 4) return reject("usage: check <input> <solution-output> <brute-output>");
    ifstream in(argv[1]), sol(argv[2]), brute(argv[3]);
    int n, m;
    in >> n >> m;
    root.resize(n + 1);
    iota(root.begin(), root.end(), 0);
    int comps = n;
    for (int i = 0; i < m; ++i) {
        int a, b;
        in >> a >> b;
        comps -= unite(a, b);
    }
    long long k, best;
    if (!(sol >> k)) return reject("no k");
    if (!(brute >> best)) best = comps - 1;
    if (k != best) return reject("k is not the minimum number of new roads");
    for (long long i = 0; i < k; ++i) {
        int a, b;
        if (!(sol >> a >> b)) return reject("fewer than k roads");
        if (a < 1 || a > n || b < 1 || b > n) return reject("city out of range");
        comps -= unite(a, b);
    }
    string extra;
    if (sol >> extra) return reject("extra output");
    if (comps != 1) return reject("the cities are not all connected");
    return 0;
}
