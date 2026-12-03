// Problem: Word Combinations
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1731
// Topic: trie, DP on strings, dictionary segmentation
// Idea: dp[i] = number of ways to split the suffix s[i, n) into dictionary words (dp[n] = 1).
// Insert all words into a trie (templates/strings/trie-basic.cpp: 0-based strings, node 0 =
// root). For each i from n - 1 down to 0, walk s[i], s[i+1], ... down the trie; every node with
// end_count > 0 reached after s[j] is a word s[i, j+1), which adds dp[j + 1]. Stop at a missing edge.
// Complexity: O(total length) to build, O(n * L) for the DP (L = longest word, at most n).

#include <array>
#include <iostream>
#include <string>
#include <vector>

using namespace std;

static const int MOD = 1'000'000'007;

struct Trie {
    struct Node {
        array<int, 26> next{};
        int end_count = 0;
        int pass_count = 0;
        Node() { next.fill(-1); }
    };

    vector<Node> nodes = {Node()};

    void insert(const string &s) {
        int cur = 0;
        nodes[cur].pass_count++;
        for (char ch : s) {
            int c = ch - 'a';
            if (nodes[cur].next[c] == -1) {
                nodes[cur].next[c] = static_cast<int>(nodes.size());
                nodes.push_back(Node());
            }
            cur = nodes[cur].next[c];
            nodes[cur].pass_count++;
        }
        nodes[cur].end_count++;
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    string s;
    int k;
    cin >> s >> k;

    Trie trie;
    for (int i = 0; i < k; ++i) {
        string word;
        cin >> word;
        trie.insert(word);
    }

    int n = static_cast<int>(s.size());
    vector<long long> dp(n + 1, 0);
    dp[n] = 1;
    for (int i = n - 1; i >= 0; --i) {
        int node = 0;
        for (int j = i; j < n; ++j) {
            node = trie.nodes[node].next[s[j] - 'a'];
            if (node == -1) break;                       // no stored word starts with s[i, j+1)
            if (trie.nodes[node].end_count > 0)          // s[i, j+1) is a word
                dp[i] = (dp[i] + trie.nodes[node].end_count * dp[j + 1]) % MOD;
        }
    }

    cout << dp[0] << '\n';
    return 0;
}
