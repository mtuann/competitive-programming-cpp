// Brute force for CSES 1723 Graph Paths I: the DP ways[t][v] = number of walks 1 ~> v with t edges, one edge
// list pass per step: O(k m). Only for the small and edge tests (k up to a few thousand).
#include <iostream>
#include <utility>
#include <vector>
using namespace std;

int main() {
    const long long MOD = 1000000007LL;
    int n, m;
    long long k;
    cin >> n >> m >> k;
    vector<pair<int, int>> e(m);
    for (auto &[a, b] : e) cin >> a >> b;
    vector<long long> ways(n + 1, 0);
    ways[1] = 1;
    for (long long t = 0; t < k; ++t) {
        vector<long long> next(n + 1, 0);
        for (auto [a, b] : e) next[b] = (next[b] + ways[a]) % MOD;
        ways = next;
    }
    cout << ways[n] << '\n';
}
