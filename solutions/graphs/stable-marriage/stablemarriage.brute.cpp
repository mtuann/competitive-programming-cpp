// Brute force for UVa 1175 Ladies' Choice (n <= 7): try every assignment of boys to girls, keep the stable ones, and
// print the one that gives every girl her best stable partner (it exists and is unique: Gale-Shapley's theorem; the
// brute force asserts it instead of assuming it). O(n! * n^2) per test.
#include <algorithm>
#include <cassert>
#include <iostream>
#include <numeric>
#include <vector>
using namespace std;

int main() {
    int t;
    cin >> t;
    for (int tc = 0; tc < t; ++tc) {
        int n;
        cin >> n;
        vector<vector<int>> rg(n + 1, vector<int>(n + 1)), rb(n + 1, vector<int>(n + 1));  // rank, smaller = better
        for (int g = 1; g <= n; ++g)
            for (int k = 0; k < n; ++k) {
                int b;
                cin >> b;
                rg[g][b] = k;
            }
        for (int b = 1; b <= n; ++b)
            for (int k = 0; k < n; ++k) {
                int g;
                cin >> g;
                rb[b][g] = k;
            }
        vector<int> perm(n), best(n + 1, n), answer;
        iota(perm.begin(), perm.end(), 1);
        vector<vector<int>> stables;
        do {  // perm[g - 1] = boy of girl g
            vector<int> girl_of(n + 1);
            for (int g = 1; g <= n; ++g) girl_of[perm[g - 1]] = g;
            bool ok = true;
            for (int g = 1; g <= n && ok; ++g)
                for (int b = 1; b <= n && ok; ++b)
                    if (rg[g][b] < rg[g][perm[g - 1]] && rb[b][g] < rb[b][girl_of[b]]) ok = false;
            if (!ok) continue;
            stables.push_back(perm);
            for (int g = 1; g <= n; ++g) best[g] = min(best[g], rg[g][perm[g - 1]]);
        } while (next_permutation(perm.begin(), perm.end()));
        for (const auto &s : stables) {
            bool all = true;
            for (int g = 1; g <= n; ++g) all = all && rg[g][s[g - 1]] == best[g];
            if (all) answer = s;
        }
        assert(!answer.empty());
        if (tc) cout << '\n';
        for (int b : answer) cout << b << '\n';
    }
    return 0;
}
