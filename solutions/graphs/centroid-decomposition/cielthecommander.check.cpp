// Checker for Codeforces 321C Ciel the Commander: any valid plan is accepted.
// Usage: ./check <in> <sol-out> <brute-out>; exit 0 = accept.
// A plan always exists here (a centroid decomposition needs at most 17 letters for n <= 10^5), so
// "Impossible!" is rejected. Otherwise there must be n letters 'A'..'Z', and the rule is checked in
// O(26 n): for each letter c, among the vertices whose letter is c or lower-ranked (>= c), every
// connected component may hold at most one vertex with letter exactly c (two of them in one
// component would be joined by a path with no higher-ranked officer). The brute output is unused.
#include <fstream>
#include <iostream>
#include <numeric>
#include <string>
#include <vector>
using namespace std;

int fail(const string &why) {
    cerr << "WRONG: " << why << '\n';
    return 1;
}

vector<int> par;
int find(int x) {
    while (par[x] != x) x = par[x] = par[par[x]];
    return x;
}

int main(int argc, char **argv) {
    if (argc < 4) return 2;
    ifstream in(argv[1]), so(argv[2]);
    int n;
    in >> n;
    vector<int> ea(n - 1), eb(n - 1);
    for (int i = 0; i < n - 1; ++i) in >> ea[i] >> eb[i];
    vector<char> r(n + 1);
    for (int i = 1; i <= n; ++i) {
        string t;
        if (!(so >> t)) return fail("only " + to_string(i - 1) + " letters");
        if (t == "Impossible!") return fail("printed Impossible! but a plan always exists");
        if (t.size() != 1 || t[0] < 'A' || t[0] > 'Z') return fail("bad token '" + t + "'");
        r[i] = t[0];
    }
    string extra;
    if (so >> extra) return fail("extra output");
    for (char c = 'A'; c <= 'Z'; ++c) {
        par.assign(n + 1, 0);
        iota(par.begin(), par.end(), 0);
        for (int i = 0; i < n - 1; ++i)
            if (r[ea[i]] >= c && r[eb[i]] >= c) par[find(ea[i])] = find(eb[i]);
        vector<int> seen(n + 1, 0);
        for (int v = 1; v <= n; ++v)
            if (r[v] == c && seen[find(v)]++)
                return fail(string("two officers of rank ") + c + " see each other (one is city " + to_string(v) + ")");
    }
    return 0;
}
