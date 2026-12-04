// Brute force for Luogu P4716: every non-root vertex picks one entering edge (self-loops excluded) in every possible
// way; a choice is valid when following the picked edges backwards from every vertex reaches r. Exponential: only for
// the small and edge tests (product of the in-degrees at most a few hundred thousand).
#include <iostream>
#include <vector>

using namespace std;

int main() {
    int n, m, r;
    if (!(cin >> n >> m >> r)) return 0;
    vector<int> eu(m), ev(m);
    vector<long long> ew(m);
    vector<vector<int>> into(n + 1);
    for (int i = 0; i < m; ++i) {
        cin >> eu[i] >> ev[i] >> ew[i];
        if (eu[i] != ev[i]) into[ev[i]].push_back(i);
    }
    for (int v = 1; v <= n; ++v)
        if (v != r && into[v].empty()) { cout << -1 << '\n'; return 0; }
    bool found = false;
    long long best = 0;
    vector<int> pick(n + 1, 0);
    while (true) {
        long long sum = 0;
        bool ok = true;
        for (int v = 1; v <= n && ok; ++v) {
            if (v == r) continue;
            sum += ew[into[v][pick[v]]];
            int x = v, steps = 0;
            while (x != r && steps <= n) x = eu[into[x][pick[x]]], ++steps;
            ok = x == r;
        }
        if (ok && (!found || sum < best)) best = sum, found = true;
        int v = 1;
        while (v <= n && (v == r || ++pick[v] == (int)into[v].size())) {
            if (v != r) pick[v] = 0;
            ++v;
        }
        if (v > n) break;
    }
    cout << (found ? best : -1) << '\n';
    return 0;
}
