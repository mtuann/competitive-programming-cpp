// Template: suffix automaton (SAM)
// Signal: one base string, built left to right, and every question is about all of its substrings
// (distinct count, occurrence count of a pattern, longest common substring with another string).
// Assumes: 0-based std::string over lowercase 'a'-'z'; state 0 is the root, len 0, link -1.
// Exposes: SuffixAutomaton with extend(ch), build(s), distinct_substrings(), find(p),
//          occurrences(), longest_common_substring(t), order_by_len().
// Complexity: O(n * 26) time and memory to build; at most 2n - 1 states and 3n - 4 transitions.
// Main trap: a clone is a structural split, not a new end position, so its occ starts at 0.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/strings/suffix-automaton/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/strings/suffix-automaton/distinctsubstrings/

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
        st[cur].occ = 1;  // a real state: one new end position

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

    void build(const string &s) {
        for (char ch : s) {
            extend(ch);
        }
    }

    // Sum over non-root states of the length interval (len[link[v]], len[v]].
    long long distinct_substrings() const {
        long long answer = 0;
        for (int v = 1; v < static_cast<int>(st.size()); ++v) {
            answer += st[v].len - st[st[v].link].len;
        }
        return answer;
    }

    // State reached by reading p from the root, or -1 when p is not a substring.
    int find(const string &p) const {
        int v = 0;
        for (char ch : p) {
            int c = ch - 'a';
            if (st[v].next[c] == -1) return -1;
            v = st[v].next[c];
        }
        return v;
    }

    // All states in increasing len order (counting sort): the topological order of the link tree.
    vector<int> order_by_len() const {
        int m = static_cast<int>(st.size());
        int max_len = 0;
        for (const State &v : st) max_len = max(max_len, v.len);
        vector<int> cnt(max_len + 2, 0), order(m);
        for (const State &v : st) ++cnt[v.len];
        for (int i = 1; i <= max_len; ++i) cnt[i] += cnt[i - 1];
        for (int v = m - 1; v >= 0; --v) order[--cnt[st[v].len]] = v;
        return order;
    }

    // occ[v] = number of occurrences in s of every substring of class v (occ[0] is meaningless).
    vector<long long> occurrences() const {
        vector<long long> occ(st.size());
        for (int v = 0; v < static_cast<int>(st.size()); ++v) occ[v] = st[v].occ;
        vector<int> order = order_by_len();
        for (int i = static_cast<int>(order.size()) - 1; i >= 1; --i) {
            int v = order[i];
            occ[st[v].link] += occ[v];
        }
        return occ;
    }

    // Length of the longest string that is a substring of both the base string and t.
    int longest_common_substring(const string &t) const {
        int v = 0, cur = 0, best = 0;
        for (char ch : t) {
            int c = ch - 'a';
            while (v != 0 && st[v].next[c] == -1) {
                v = st[v].link;
                cur = st[v].len;  // shrink to what the fallback class really holds
            }
            if (st[v].next[c] != -1) {
                v = st[v].next[c];
                ++cur;
            } else {
                v = 0;
                cur = 0;
            }
            best = max(best, cur);
        }
        return best;
    }
};

int main() {
    SuffixAutomaton sam;
    sam.build("abaa");
    cout << sam.distinct_substrings() << '\n';                  // 8
    cout << sam.occurrences()[sam.find("a")] << '\n';           // 3
    cout << sam.longest_common_substring("cbaad") << '\n';      // 3 ("baa")
    return 0;
}
