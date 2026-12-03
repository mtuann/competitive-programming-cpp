// Template: trie (prefix tree) over lowercase words, with counters for a multiset of words
// Signal: many words share prefixes; queries walk one character at a time ("is w stored?",
//         "how many stored words start with p?", "which stored words start at position i of s?").
// Assumes: 0-based std::string over 'a'-'z'; node 0 is the root (the empty prefix); next[c] == -1
//          means "no child"; pass_count counts the root too, so nodes[0].pass_count = number of words.
//          erase(s) requires that s is stored (contains(s) is true).
// Exposes: Trie with insert(s), erase(s), contains(s), count_prefix(p), and the node fields
//          next[26], pass_count (words through the node), end_count (words ending at it).
// Complexity: O(|s|) time per operation; at most 1 + (total inserted length) nodes of 112 bytes
//             each (26 child ints + 2 counters); nodes are never freed by erase.
// Main trap: confusing pass_count (prefix frequency) with end_count (exact word count), and
//            answering "is w stored?" from the path alone without checking end_count.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/strings/trie/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/strings/trie/wordcombinations/

#include <array>
#include <iostream>
#include <string>
#include <vector>

using namespace std;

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

    bool contains(const string &s) const {
        int cur = 0;
        for (char ch : s) {
            int c = ch - 'a';
            cur = nodes[cur].next[c];
            if (cur == -1) {
                return false;
            }
        }
        return nodes[cur].end_count > 0;
    }

    // Number of stored words (with multiplicity) that start with p; count_prefix("") = all words.
    int count_prefix(const string &p) const {
        int cur = 0;
        for (char ch : p) {
            cur = nodes[cur].next[ch - 'a'];
            if (cur == -1) return 0;
        }
        return nodes[cur].pass_count;
    }

    // Removes one copy of s. Precondition: contains(s). Nodes stay allocated; a node with
    // pass_count == 0 is dead (no stored word passes through it) but its edge remains.
    void erase(const string &s) {
        int cur = 0;
        nodes[cur].pass_count--;
        for (char ch : s) {
            cur = nodes[cur].next[ch - 'a'];
            nodes[cur].pass_count--;
        }
        nodes[cur].end_count--;
    }
};

int main() {
    Trie trie;
    for (string w : {"ab", "abab", "c", "cb"}) trie.insert(w);
    cout << trie.nodes.size() << '\n';           // 7 nodes: "", a, ab, aba, abab, c, cb
    cout << trie.contains("ab") << ' ' << trie.contains("aba") << '\n';   // 1 0
    cout << trie.count_prefix("ab") << '\n';     // 2 (ab, abab)
    trie.erase("ab");
    cout << trie.contains("ab") << ' ' << trie.count_prefix("ab") << '\n'; // 0 1
    return 0;
}
