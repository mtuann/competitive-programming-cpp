// Template: Eertree / Palindromic Tree
// Signal: one string is read left to right and the task is about its distinct
// palindromic substrings: how many there are, how often each occurs, how many
// palindromes end at each position, or a DP over the palindrome dictionary.
// Assumes: lowercase English letters 'a'-'z'; the string is append-only.
// State: node 0 is the odd root (len -1), node 1 is the even root (len 0),
// `last` is the longest palindromic suffix of the processed prefix.
// Exposes: add_char(), build(), distinct_palindrome_count(),
// longest_suffix_length(), suffix_palindrome_count(), prefix_distinct_counts(),
// prefix_suffix_counts(), order_by_len(), occurrences().
// Complexity: O(n * sigma) memory and O(n) amortized time for the walks.
// Main trap: `occ` counts how often a node is the LONGEST palindromic suffix;
// the real occurrence count only appears after pushing occ down the links.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/strings/eertree/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/strings/eertree/distinctpalindromicsubstrings/

#include <algorithm>
#include <array>
#include <iostream>
#include <string>
#include <vector>

using namespace std;

struct Eertree {
    static constexpr int ALPHABET = 26;

    struct Node {
        array<int, ALPHABET> next;
        int len = 0;
        int link = 0;
        int depth = 0;     // number of palindromic suffixes of this palindrome, itself included
        long long occ = 0; // times this node was the longest palindromic suffix
        int first_pos = -1;

        explicit Node(int palindrome_len = 0) : len(palindrome_len) {
            next.fill(-1);
        }
    };

    vector<Node> tree;
    string s;
    int last = 1;

    Eertree() {
        init();
    }

    void init() {
        tree.clear();
        tree.push_back(Node(-1));  // odd root
        tree.push_back(Node(0));   // even root
        tree[0].link = 0;
        tree[1].link = 0;
        s.clear();
        last = 1;
    }

    static int letter_id(char c) {
        return c - 'a';
    }

    // Longest palindromic suffix of s[0..pos] that can be wrapped by s[pos],
    // found by walking suffix links down from v.
    int get_link(int v, int pos) const {
        while (pos - 1 - tree[v].len < 0 || s[pos - 1 - tree[v].len] != s[pos]) {
            v = tree[v].link;
        }
        return v;
    }

    // Appends one character; returns true when a new distinct palindrome appeared.
    bool add_char(char c) {
        s.push_back(c);
        int pos = static_cast<int>(s.size()) - 1;
        int x = letter_id(c);

        int cur = get_link(last, pos);
        if (tree[cur].next[x] != -1) {
            last = tree[cur].next[x];
            ++tree[last].occ;
            return false;
        }

        int now = static_cast<int>(tree.size());
        tree.push_back(Node(tree[cur].len + 2));
        tree[now].occ = 1;
        tree[now].first_pos = pos;
        tree[cur].next[x] = now;

        if (tree[now].len == 1) {
            tree[now].link = 1;  // a single letter: its only proper palindromic suffix is empty
        } else {
            tree[now].link = tree[get_link(tree[cur].link, pos)].next[x];
        }
        tree[now].depth = tree[tree[now].link].depth + 1;

        last = now;
        return true;
    }

    void build(const string& t) {
        init();
        for (char c : t) {
            add_char(c);
        }
    }

    int distinct_palindrome_count() const {
        return static_cast<int>(tree.size()) - 2;
    }

    int longest_suffix_length() const {
        return tree[last].len;
    }

    // Number of palindromes ending at the last processed position.
    int suffix_palindrome_count() const {
        return tree[last].depth;
    }

    vector<int> prefix_distinct_counts(const string& t) {
        init();
        vector<int> ans;
        ans.reserve(t.size());
        for (char c : t) {
            add_char(c);
            ans.push_back(distinct_palindrome_count());
        }
        return ans;
    }

    vector<int> prefix_suffix_counts(const string& t) {
        init();
        vector<int> ans;
        ans.reserve(t.size());
        for (char c : t) {
            add_char(c);
            ans.push_back(suffix_palindrome_count());
        }
        return ans;
    }

    // Nodes sorted by decreasing len; every node comes before its suffix link.
    vector<int> order_by_len() const {
        int m = static_cast<int>(tree.size()), max_len = 0;
        for (const Node& v : tree) max_len = max(max_len, v.len);
        vector<int> cnt(max_len + 2, 0), order(m);
        for (const Node& v : tree) ++cnt[max(v.len, 0)];
        for (int i = 1; i <= max_len; ++i) cnt[i] += cnt[i - 1];
        for (int v = m - 1; v >= 0; --v) order[--cnt[max(tree[v].len, 0)]] = v;
        reverse(order.begin(), order.end());
        return order;
    }

    // occurrences()[v] = how many times the palindrome of node v occurs in s.
    vector<long long> occurrences() const {
        vector<long long> occ(tree.size());
        for (size_t v = 0; v < tree.size(); ++v) occ[v] = tree[v].occ;
        for (int v : order_by_len())
            if (v > 1) occ[tree[v].link] += occ[v];
        return occ;
    }
};

int main() {
    Eertree ert;
    const string demo = "abaabab";

    vector<int> prefix_counts = ert.prefix_distinct_counts(demo);
    for (size_t i = 0; i < prefix_counts.size(); ++i) {
        cout << (i ? " " : "") << prefix_counts[i];
    }
    cout << '\n';

    cout << ert.longest_suffix_length() << '\n';

    vector<long long> occ = ert.occurrences();
    cout << occ[2] << ' ' << occ[3] << '\n';  // the single letters 'a' and 'b'
    return 0;
}
