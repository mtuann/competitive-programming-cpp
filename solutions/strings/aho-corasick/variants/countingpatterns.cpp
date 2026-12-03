// Problem: Counting Patterns
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/2103
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/strings/aho-corasick/
// For each pattern: the number of positions where it occurs. Same scan and reverse-BFS push as
// Finding Patterns: after the push, visits[terminal(p)] = number of text positions whose state has
// p's node on its failure chain = number of occurrences of p (one per end position).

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
    vector<int> terminal(k);
    for (int i = 0; i < k; ++i) {
        string p;
        cin >> p;
        terminal[i] = ac.add_word(p);
    }
    ac.build();

    vector<int> visits(ac.trie.size(), 0);
    int v = 0;
    for (char ch : text) {
        v = ac.trie[v].next[ch - 'a'];
        ++visits[v];
    }
    for (int i = static_cast<int>(ac.order.size()) - 1; i >= 0; --i) {
        int u = ac.order[i];
        visits[ac.trie[u].link] += visits[u];
    }
    for (int i = 0; i < k; ++i) cout << visits[terminal[i]] << '\n';
    return 0;
}
