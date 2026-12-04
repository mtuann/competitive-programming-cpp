// Brute force for Library Checker "Rooted Tree Topological Order with Minimum Inversions" (N <= 10):
// every permutation, kept if every parent comes before its child; prints the minimum X and the first
// permutation (in lexicographic order) that reaches it. It knows nothing about ratios or blocks.
#include <algorithm>
#include <climits>
#include <iostream>
#include <numeric>
#include <vector>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> par(n, -1);
    for (int i = 1; i < n; ++i) cin >> par[i];
    vector<long long> c(n), d(n);
    for (auto &x : c) cin >> x;
    for (auto &x : d) cin >> x;
    vector<int> p(n), best;
    iota(p.begin(), p.end(), 0);
    long long bx = LLONG_MAX;
    do {
        vector<char> seen(n, 0);
        long long x = 0, sd = 0;
        bool ok = true;
        for (int v : p) {
            if (par[v] >= 0 && !seen[par[v]]) { ok = false; break; }
            seen[v] = 1;
            x += c[v] * sd, sd += d[v];
        }
        if (ok && x < bx) bx = x, best = p;
    } while (next_permutation(p.begin(), p.end()));
    cout << bx << '\n';
    for (int i = 0; i < n; ++i) cout << best[i] << (i + 1 == n ? '\n' : ' ');
}
