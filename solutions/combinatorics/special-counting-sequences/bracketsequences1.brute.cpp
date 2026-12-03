// Brute force for CSES Bracket Sequences I: the balance DP, no binomials.
// ways[h] = valid prefixes of the current length with balance h; O(n^2). Small inputs only (n up to a few thousand).
#include <iostream>
#include <vector>
using namespace std;

int main() {
    const long long MOD = 1000000007;
    int n;
    cin >> n;
    vector<long long> ways(n + 2, 0);
    ways[0] = 1;                                         // the empty prefix
    for (int i = 0; i < n; ++i) {
        vector<long long> next(n + 2, 0);
        for (int h = 0; h <= n; ++h) {
            if (!ways[h]) continue;
            next[h + 1] = (next[h + 1] + ways[h]) % MOD;  // append '('
            if (h > 0) next[h - 1] = (next[h - 1] + ways[h]) % MOD;   // append ')'
        }
        ways = next;
    }
    cout << ways[0] << '\n';
    return 0;
}
