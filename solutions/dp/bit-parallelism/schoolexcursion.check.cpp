// Checker for School Excursion: ./check <in> <solution-output> <brute-output>; exit 0 = accepted.
// The answer is unique. When the brute force ran (small tests) its output is the reference; on max tests
// (<brute-output> empty) the reference is recomputed here by a third, independent method: components by
// iterative DFS, then the bounded-knapsack "copies used" DP over the distinct sizes, O(n * distinct sizes)
// = at most 1e5 * 446 steps, with no bitset and no splitting.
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
    vector<char> can(n + 1, 0);
    vector<int> used(n + 1, 0);
    can[0] = 1;
    for (int s = 1; s <= n; ++s) {
        if (!cnt[s]) continue;
        for (int x = 0; x <= n; ++x) {  // used[x] = fewest copies of s needed to reach x in this round
            if (can[x]) used[x] = 0;
            else if (x >= s && can[x - s] && used[x - s] < cnt[s]) can[x] = 1, used[x] = used[x - s] + 1;
        }
    }
    string out;
    for (int k = 1; k <= n; ++k) out += can[k] ? '1' : '0';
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
