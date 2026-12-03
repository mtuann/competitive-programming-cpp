// Problem: Pattern Positions
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/2104
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/strings/aho-corasick/
// For each pattern: the first 1-based position where it occurs, or -1. Record the first text index
// at which each node is the current state, push the minimum up the failure links in reverse BFS
// order; the first occurrence of p ends at first[terminal(p)], so it starts at that index - |p| + 2.

#include <algorithm>
#include <array>
#include <iostream>
#include <queue>
#include <string>
#include <vector>

using namespace std;

// The Aho-Corasick template (templates/strings/aho-corasick.cpp) without count_matches.

struct AhoCorasick {
    struct Node {
        array<int, 26> next{};
        int link = 0;
        int out = 0;
        Node() { next.fill(-1); }
    };

    vector<Node> trie = {Node()};
    vector<int> order;  // non-root nodes in BFS order, filled by build()

    int add_word(const string &s) {
        int v = 0;
        for (char ch : s) {
            int c = ch - 'a';
            if (trie[v].next[c] == -1) {
                trie[v].next[c] = static_cast<int>(trie.size());
                trie.push_back(Node());
            }
            v = trie[v].next[c];
        }
        trie[v].out++;
        return v;
    }

    void build() {
        queue<int> q;
        for (int c = 0; c < 26; ++c) {
            int u = trie[0].next[c];
            if (u != -1) {
                trie[u].link = 0;
                q.push(u);
            } else {
                trie[0].next[c] = 0;
            }
        }
        while (!q.empty()) {
            int v = q.front();
            q.pop();
            order.push_back(v);
            trie[v].out += trie[trie[v].link].out;
            for (int c = 0; c < 26; ++c) {
                int u = trie[v].next[c];
                if (u != -1) {
                    trie[u].link = trie[trie[v].link].next[c];
                    q.push(u);
                } else {
                    trie[v].next[c] = trie[trie[v].link].next[c];
                }
            }
        }
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    string text;
    int k;
    cin >> text >> k;
    AhoCorasick ac;
    vector<int> terminal(k), len(k);
    for (int i = 0; i < k; ++i) {
        string p;
        cin >> p;
        terminal[i] = ac.add_word(p);
        len[i] = static_cast<int>(p.size());
    }
    ac.build();

    const int NONE = static_cast<int>(text.size());  // "never visited"
    vector<int> first(ac.trie.size(), NONE);
    int v = 0;
    for (int i = 0; i < static_cast<int>(text.size()); ++i) {
        v = ac.trie[v].next[text[i] - 'a'];
        first[v] = min(first[v], i);
    }
    for (int i = static_cast<int>(ac.order.size()) - 1; i >= 0; --i) {
        int u = ac.order[i];
        int &up = first[ac.trie[u].link];
        up = min(up, first[u]);
    }
    for (int i = 0; i < k; ++i) {
        int end = first[terminal[i]];
        cout << (end == NONE ? -1 : end - len[i] + 2) << '\n';
    }
    return 0;
}
