// Problem: String (variant: suffix automaton)
// Judge: Codeforces 123D
// Source URL: https://codeforces.com/problemset/problem/123/D
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/strings/suffix-automaton/
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/strings/suffix-tree/string/
// Idea: F(s, x) = occ(x) (occ(x) + 1) / 2 for a substring occurring occ(x) times. A non-root state v of the
// suffix automaton holds len[v] - len[link[v]] distinct substrings, all with the same occ[v] (the endpos
// size, pushed down the suffix links in decreasing len; clones start at 0). Answer = sum over v of
// (len[v] - len[link[v]]) * occ[v] (occ[v] + 1) / 2. The automaton is the one of
// solutions/strings/suffix-automaton/maxoccurrencetimeslength.cpp. O(26 n) time; 64-bit answer.

#include <algorithm>
#include <array>
#include <iostream>
#include <string>
#include <vector>

using namespace std;

struct SuffixAutomaton {
    struct State {
        int len = 0;
        int link = -1;
        long long occ = 0;
        array<int, 26> next{};

        State() { next.fill(-1); }
    };

    vector<State> st = {State()};
    int last = 0;

    void extend(char ch) {
        int c = ch - 'a';
        int cur = static_cast<int>(st.size());
        st.push_back(State());
        st[cur].len = st[last].len + 1;
        st[cur].occ = 1;

        int p = last;
        while (p != -1 && st[p].next[c] == -1) {
            st[p].next[c] = cur;
            p = st[p].link;
        }

        if (p == -1) {
            st[cur].link = 0;
        } else {
            int q = st[p].next[c];
            if (st[p].len + 1 == st[q].len) {
                st[cur].link = q;
            } else {
                int clone = static_cast<int>(st.size());
                st.push_back(st[q]);
                st[clone].len = st[p].len + 1;
                st[clone].occ = 0;  // structural split, not a new end position
                while (p != -1 && st[p].next[c] == q) {
                    st[p].next[c] = clone;
                    p = st[p].link;
                }
                st[q].link = clone;
                st[cur].link = clone;
            }
        }

        last = cur;
    }

    vector<long long> occurrences() const {
        int m = static_cast<int>(st.size());
        int max_len = 0;
        for (const State &v : st) max_len = max(max_len, v.len);
        vector<int> cnt(max_len + 2, 0), order(m);
        for (const State &v : st) ++cnt[v.len];
        for (int i = 1; i <= max_len; ++i) cnt[i] += cnt[i - 1];
        for (int v = m - 1; v >= 0; --v) order[--cnt[st[v].len]] = v;

        vector<long long> occ(m);
        for (int v = 0; v < m; ++v) occ[v] = st[v].occ;
        for (int i = m - 1; i >= 1; --i) occ[st[order[i]].link] += occ[order[i]];
        return occ;
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    string s;
    cin >> s;
    SuffixAutomaton sam;
    sam.st.reserve(2 * s.size() + 1);
    for (char ch : s) sam.extend(ch);
    vector<long long> occ = sam.occurrences();
    long long answer = 0;
    for (int v = 1; v < static_cast<int>(sam.st.size()); ++v) {
        long long strings = sam.st[v].len - sam.st[sam.st[v].link].len;
        answer += strings * (occ[v] * (occ[v] + 1) / 2);
    }
    cout << answer << '\n';
    return 0;
}
