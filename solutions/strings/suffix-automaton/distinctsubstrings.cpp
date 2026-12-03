// Problem: Distinct Substrings
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/2105
// Topic: suffix automaton
// Idea: each non-root state v of the suffix automaton represents exactly the substrings whose
// lengths lie in (len[link[v]], len[v]], and every substring belongs to exactly one state, so the
// number of distinct substrings is the sum of len[v] - len[link[v]] over all non-root states.
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/strings/suffix-automaton/distinctsubstrings/

#include <array>
#include <iostream>
#include <string>
#include <vector>

using namespace std;

struct SuffixAutomaton {
    struct State {
        int len = 0;
        int link = -1;
        array<int, 26> next{};

        State() { next.fill(-1); }
    };

    vector<State> st = {State()};
    int last = 0;

    explicit SuffixAutomaton(int max_length = 0) {
        if (max_length > 0) st.reserve(2 * static_cast<size_t>(max_length));
    }

    void extend(char ch) {
        int c = ch - 'a';
        int cur = static_cast<int>(st.size());
        st.push_back(State());
        st[cur].len = st[last].len + 1;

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

    long long distinct_substrings() const {
        long long total = 0;
        for (int v = 1; v < static_cast<int>(st.size()); ++v) {
            total += st[v].len - st[st[v].link].len;
        }
        return total;
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    string s;
    if (!(cin >> s)) return 0;

    SuffixAutomaton sam(static_cast<int>(s.size()));
    for (char ch : s) sam.extend(ch);

    cout << sam.distinct_substrings() << '\n';
    return 0;
}
