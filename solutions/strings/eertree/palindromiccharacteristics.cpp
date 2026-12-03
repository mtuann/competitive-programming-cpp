// Problem: Palindromic characteristics
// Judge: Codeforces
// Source URL: https://codeforces.com/problemset/problem/835/D
// Topic: eertree
// Idea: a k-palindrome is a palindrome whose half is a (k-1)-palindrome, so every substring that
// matters is a palindrome and lives in one eertree node. Besides the suffix link, each node keeps
// a "half link": the longest palindromic suffix of length at most len/2. The half of the node is a
// palindrome exactly when that link has length len/2, and then k[v] = k[half[v]] + 1, else k[v] = 1.
// Each node is then worth occ[v] occurrences, and a k-palindrome is also a j-palindrome for j < k,
// so the answer is a suffix sum over k.
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/strings/eertree/palindromiccharacteristics/

#include <algorithm>
#include <array>
#include <iostream>
#include <string>
#include <vector>

using namespace std;

struct Eertree {
    struct Node {
        array<int, 26> next;
        int len = 0;
        int link = 0;
        int half = 0;
        int kval = 0;
        long long occ = 0;

        explicit Node(int palindrome_len = 0) : len(palindrome_len) {
            next.fill(-1);
        }
    };

    vector<Node> tree = {Node(-1), Node(0)};
    string s;
    int last = 1;

    Eertree() {
        tree[0].link = 0;
        tree[1].link = 0;
    }

    int get_link(int v, int pos) const {
        while (pos - 1 - tree[v].len < 0 || s[pos - 1 - tree[v].len] != s[pos]) v = tree[v].link;
        return v;
    }

    // Longest candidate whose wrapped length len + 2 still fits in half of total.
    int get_half(int v, int pos, int half_len) const {
        while (pos - 1 - tree[v].len < 0 || s[pos - 1 - tree[v].len] != s[pos] ||
               tree[v].len + 2 > half_len)
            v = tree[v].link;
        return v;
    }

    void add_char(char c) {
        s.push_back(c);
        int pos = static_cast<int>(s.size()) - 1;
        int x = c - 'a';

        int cur = get_link(last, pos);
        if (tree[cur].next[x] != -1) {
            last = tree[cur].next[x];
            ++tree[last].occ;
            return;
        }

        int now = static_cast<int>(tree.size());
        tree.push_back(Node(tree[cur].len + 2));
        tree[now].occ = 1;
        tree[cur].next[x] = now;
        int len = tree[now].len;

        if (len == 1) {
            tree[now].link = 1;
        } else {
            tree[now].link = tree[get_link(tree[cur].link, pos)].next[x];
        }

        if (len <= 2) {
            tree[now].half = tree[now].link;
        } else {
            tree[now].half = tree[get_half(tree[cur].half, pos, len / 2)].next[x];
        }
        tree[now].kval = tree[tree[now].half].len == len / 2 ? tree[tree[now].half].kval + 1 : 1;

        last = now;
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    string s;
    if (!(cin >> s)) return 0;
    int n = static_cast<int>(s.size());

    Eertree ert;
    ert.tree.reserve(n + 2);
    for (char c : s) ert.add_char(c);

    int m = static_cast<int>(ert.tree.size());
    int max_len = 0;
    for (const Eertree::Node &v : ert.tree) max_len = max(max_len, v.len);
    vector<int> bucket(max_len + 2, 0), order(m);
    for (const Eertree::Node &v : ert.tree) ++bucket[max(v.len, 0)];
    for (int i = 1; i <= max_len; ++i) bucket[i] += bucket[i - 1];
    for (int v = m - 1; v >= 0; --v) order[--bucket[max(ert.tree[v].len, 0)]] = v;

    vector<long long> ans(n + 2, 0);
    for (int i = m - 1; i >= 0; --i) {  // decreasing len: a node before its suffix link
        int v = order[i];
        if (v > 1) {
            ans[ert.tree[v].kval] += ert.tree[v].occ;
            ert.tree[ert.tree[v].link].occ += ert.tree[v].occ;
        }
    }
    for (int k = n; k >= 1; --k) ans[k] += ans[k + 1];

    for (int k = 1; k <= n; ++k) cout << ans[k] << " \n"[k == n];
    return 0;
}
