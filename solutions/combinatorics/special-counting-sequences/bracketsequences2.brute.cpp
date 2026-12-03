// Brute force for CSES Bracket Sequences II: simulate the prefix, then the balance DP over the remaining
// positions (no binomials, no reflection). O((n - k) * n). Small inputs only.
#include <iostream>
#include <string>
#include <vector>
using namespace std;

int main() {
    const long long MOD = 1000000007;
    int n;
    string s;
    cin >> n >> s;
    vector<long long> ways(n + 2, 0);
    ways[0] = 1;
    for (char ch : s) {                                  // the prefix is a fixed path: move the whole table
        vector<long long> next(n + 2, 0);
        for (int h = 0; h <= n; ++h) {
            if (!ways[h]) continue;
            int g = h + (ch == '(' ? 1 : -1);
            if (g >= 0 && g <= n) next[g] = (next[g] + ways[h]) % MOD;
        }
        ways = next;
    }
    for (int i = (int)s.size(); i < n; ++i) {
        vector<long long> next(n + 2, 0);
        for (int h = 0; h <= n; ++h) {
            if (!ways[h]) continue;
            next[h + 1] = (next[h + 1] + ways[h]) % MOD;
            if (h > 0) next[h - 1] = (next[h - 1] + ways[h]) % MOD;
        }
        ways = next;
    }
    cout << ways[0] << '\n';
    return 0;
}
