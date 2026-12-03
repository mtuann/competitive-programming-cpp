// Checker for CSES 1683 Planets and Kingdoms: ./check <in> <sol-out> <brute-out>; exit 0 = accept.
// Any labelling is accepted: the solution must print k and labels in 1..k, every label used. With a brute output
// the two partitions must be equal up to renaming (a bijection between the labels). Max tests (empty
// <brute-out>) check only the format.
#include <fstream>
#include <iostream>
#include <vector>
using namespace std;

bool read(ifstream &f, int n, int &k, vector<int> &lab) {
    if (!(f >> k) || k < 1 || k > n) return false;
    lab.assign(n + 1, 0);
    vector<char> used(k + 1, 0);
    for (int v = 1; v <= n; ++v) {
        if (!(f >> lab[v]) || lab[v] < 1 || lab[v] > k) return false;
        used[lab[v]] = 1;
    }
    for (int c = 1; c <= k; ++c)
        if (!used[c]) return false;
    return true;
}

int main(int argc, char **argv) {
    if (argc < 4) return 2;
    ifstream in(argv[1]), sol(argv[2]), bru(argv[3]);
    int n;
    in >> n;
    int k, kb;
    vector<int> a, b;
    if (!read(sol, n, k, a)) { cerr << "bad format\n"; return 1; }
    if (!read(bru, n, kb, b)) return 0;  // max test: no brute output
    if (k != kb) { cerr << "k = " << k << ", expected " << kb << "\n"; return 1; }
    vector<int> to(k + 1, 0), from(k + 1, 0);
    for (int v = 1; v <= n; ++v) {
        if (!to[a[v]] && !from[b[v]]) to[a[v]] = b[v], from[b[v]] = a[v];
        if (to[a[v]] != b[v] || from[b[v]] != a[v]) { cerr << "planet " << v << " is in the wrong kingdom\n"; return 1; }
    }
    return 0;
}
