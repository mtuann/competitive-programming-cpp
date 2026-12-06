// Checker for School Excursion (variant): ./check <in> <solution-output> <brute-output>; exit 0 = accepted.
// The answer is unique. When the brute force ran (small tests) its output is the reference; on max tests
// (<brute-output> empty) the reference is recomputed here by a method independent of this variant (which uses
// the "copies used" DP): components by iterative DFS, then the main solution's method, equal sizes split into
// pieces of 1, 2, 4, ... copies and one shift-OR per piece on a std::bitset, O(n sqrt(n) / 64).
#include <algorithm>
#include <bitset>
#include <fstream>
#include <iostream>
#include <string>
#include <vector>

using namespace std;

string reference(ifstream &in) {
    int n, m;
    in >> n >> m;
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < m; ++i) {
        int a, b;
        in >> a >> b;
        adj[a].push_back(b);
        adj[b].push_back(a);
    }
    vector<int> cnt(n + 1, 0);
    vector<char> seen(n + 1, 0);
    for (int s = 1; s <= n; ++s) {
        if (seen[s]) continue;
        int size = 0;
        vector<int> st = {s};
        seen[s] = 1;
        while (!st.empty()) {
            int v = st.back();
            st.pop_back();
            ++size;
            for (int u : adj[v])
                if (!seen[u]) seen[u] = 1, st.push_back(u);
        }
        cnt[size]++;
    }
    bitset<100001> reach;  // bit x: some set of components has exactly x children (n <= 1e5)
    reach[0] = 1;
    for (int s = 1; s <= n; ++s)
        for (int p = 1, c = cnt[s]; c > 0; p *= 2) {
            int take = min(p, c);  // a piece of `take` components of size s
            reach |= reach << (take * s);
            c -= take;
        }
    string out;
    for (int k = 1; k <= n; ++k) out += reach[k] ? '1' : '0';
    return out;
}

int main(int argc, char **argv) {
    if (argc < 4) return 2;
    ifstream in(argv[1]), sol(argv[2]), bru(argv[3]);
    string got, want;
    sol >> got;
    if (!(bru >> want)) want = reference(in);
    if (got != want) {
        size_t k = 0;
        while (k < got.size() && k < want.size() && got[k] == want[k]) ++k;
        cerr << "wrong answer: length " << got.size() << " (expected " << want.size() << "), first difference at k = "
             << k + 1 << ": expected " << (k < want.size() ? want[k] : '-') << ", got " << (k < got.size() ? got[k] : '-')
             << '\n';
        return 1;
    }
    string extra;
    if (sol >> extra) {
        cerr << "extra output\n";
        return 1;
    }
    return 0;
}
