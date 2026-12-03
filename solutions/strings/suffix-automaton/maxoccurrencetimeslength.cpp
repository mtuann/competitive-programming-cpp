// Problem: 【模板】后缀自动机（SAM）
// Judge: Luogu
// Source URL: https://www.luogu.com.cn/problem/P3804
// Topic: suffix automaton
// Idea: for a substring p let cnt(p) be its number of occurrences. cnt is the size of the endpos
// set, so it is the same for every substring of one automaton state, and the longest substring of a
// state gives the largest product. Give every real state one end position and every clone none,
// push the counts down the suffix links (states sorted by len), then take the largest
// cnt[v] * len[v] over the states with cnt[v] >= 2.
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/strings/suffix-automaton/maxoccurrencetimeslength/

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
    if (!(cin >> s)) return 0;

    SuffixAutomaton sam;
    sam.st.reserve(2 * s.size() + 2);
    for (char ch : s) sam.extend(ch);
    vector<long long> occ = sam.occurrences();

    long long best = 0;
    for (int v = 1; v < static_cast<int>(sam.st.size()); ++v)
        if (occ[v] >= 2) best = max(best, occ[v] * sam.st[v].len);

    cout << best << '\n';
    return 0;
}
