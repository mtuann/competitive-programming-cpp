// Brute force for CSES 1731 Word Combinations: no trie. dp[i] = ways to split s[i, n);
// for every i and every dictionary word w, add dp[i + |w|] when w occurs at i. O(n * total length).
#include <iostream>
#include <string>
#include <vector>
using namespace std;

int main() {
    const long long MOD = 1'000'000'007;
    string s;
    int k;
    cin >> s >> k;
    vector<string> words(k);
    for (auto &w : words) cin >> w;
    int n = (int)s.size();
    vector<long long> dp(n + 1, 0);
    dp[n] = 1;
    for (int i = n - 1; i >= 0; --i)
        for (const string &w : words)
            if (i + (int)w.size() <= n && s.compare(i, w.size(), w) == 0)
                dp[i] = (dp[i] + dp[i + w.size()]) % MOD;
    cout << dp[0] << '\n';
    return 0;
}
