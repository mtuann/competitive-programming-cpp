// Problem: Finding Patterns (variant: suffix automaton of the text)
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/2102
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/strings/suffix-automaton/
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/strings/aho-corasick/findingpatterns/
// Build the suffix automaton of the text (at most 2n - 1 states). Every substring of the text is a path
// from the start state, so a pattern occurs iff walking its letters from the start never hits a missing
// transition. O(26 n) to build, O(|p|) per pattern; the patterns are never stored together.

#include <array>
#include <iostream>
#include <string>
#include <vector>

using namespace std;

struct SuffixAutomaton {
    struct State {
        int len = 0, link = -1;
        array<int, 26> next;
        State() { next.fill(-1); }
    };
    vector<State> st;
    int last = 0;

    explicit SuffixAutomaton(int n) {
        st.reserve(2 * n + 1);
        st.push_back(State());
    }

    void extend(int c) {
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
                st[q].link = st[cur].link = clone;
            }
        }
        last = cur;
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    string text;
    int k;
    cin >> text >> k;
    SuffixAutomaton sam(static_cast<int>(text.size()));
    for (char ch : text) sam.extend(ch - 'a');
    string p, out;
    out.reserve(4 * static_cast<size_t>(k));
    for (int i = 0; i < k; ++i) {
        cin >> p;
        int v = 0;
        for (char ch : p) {
            v = sam.st[v].next[ch - 'a'];
            if (v == -1) break;
        }
        out += (v == -1 ? "NO\n" : "YES\n");
    }
    cout << out;
    return 0;
}
