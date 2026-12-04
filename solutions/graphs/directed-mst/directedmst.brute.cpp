// Brute force for Library Checker "Directed MST": every non-root vertex picks one entering edge in every possible
// way; the cheapest choice whose parent links all reach S is printed (X, then the parents). Exponential: small and
// edge tests only.
#include <iostream>
#include <vector>

using namespace std;

int main() {
    int n, m, s;
    if (!(cin >> n >> m >> s)) return 0;
    vector<int> ea(m), eb(m);
    vector<long long> ec(m);
    vector<vector<int>> into(n);
    for (int i = 0; i < m; ++i) cin >> ea[i] >> eb[i] >> ec[i], into[eb[i]].push_back(i);
    bool found = false;
    long long best = 0;
    vector<int> pick(n, 0), bestPick;
    while (true) {
        long long sum = 0;
        bool ok = true;
        for (int v = 0; v < n && ok; ++v) {
            if (v == s) continue;
            if (into[v].empty()) { ok = false; break; }
            sum += ec[into[v][pick[v]]];
            int x = v, steps = 0;
            while (x != s && steps <= n) x = ea[into[x][pick[x]]], ++steps;
            ok = x == s;
        }
        if (ok && (!found || sum < best)) best = sum, found = true, bestPick = pick;
        int v = 0;
        while (v < n && (v == s || into[v].empty() || ++pick[v] == (int)into[v].size())) {
            if (v != s) pick[v] = 0;
            ++v;
        }
        if (v >= n) break;
    }
    cout << best << '\n';
    for (int v = 0; v < n; ++v) cout << (v == s ? s : ea[into[v][bestPick[v]]]) << " \n"[v == n - 1];
    return 0;
}
