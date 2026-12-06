// Template: regular expression -> Thompson NFA -> (optional) DFA by subset construction -> minimal DFA
// Signal: the pattern is a small regular language (|, *, +, ?, parentheses, '.'), not one literal string
// or a fixed dictionary; full-string membership, intersection of two regexes, or counting accepted strings.
// Assumes: 0-based std::string; metacharacters ( ) | * + ? . and every other character is a literal;
//          every operand is non-empty (no "()", "a|", "|a"); matches(text) is FULL-string membership.
// Exposes: RegexNFA(re) with states / start / accept, closure(), matches(text), to_dfa(alphabet);
//          DFA with accepts(text) and minimize() (Moore partition refinement).
// Complexity: build O(m log m) time (exit lists merged small into large), at most m + 1 states; matches O(m * n); to_dfa O(D * sigma * m) for D DFA
//             states (D can be 2^m in the worst case); minimize O(D * sigma * log D) per round, at most D rounds.
// Main trap: forgetting the epsilon closure (at the start and after every character) loses matches.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/strings/regex-finite-automata/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/strings/regex-finite-automata/regexmembership/

#include <algorithm>
#include <iostream>
#include <map>
#include <string>
#include <utility>
#include <vector>

using namespace std;

struct DFA {
    string alphabet;               // column k of next[] is the character alphabet[k]
    vector<vector<int>> next;      // complete: every state has a move on every letter (a dead state if needed)
    vector<char> accepting;
    int start = 0;

    int size() const { return (int)next.size(); }

    bool accepts(const string &text) const {
        int v = start;
        for (char c : text) {
            size_t k = alphabet.find(c);
            if (k == string::npos) return false;
            v = next[v][k];
        }
        return accepting[v];
    }

    // Moore: start from {accepting, rejecting}, split classes by the classes of their successors until stable.
    // Every state must be reachable from start (to_dfa guarantees it); the result is the minimal DFA.
    DFA minimize() const {
        int n = size(), sigma = (int)alphabet.size();
        vector<int> cls(n);
        for (int v = 0; v < n; ++v) cls[v] = accepting[v] ? 1 : 0;
        int classes = -1;
        while (true) {
            map<vector<int>, int> id;
            vector<int> ncls(n);
            for (int v = 0; v < n; ++v) {
                vector<int> sig = {cls[v]};
                for (int k = 0; k < sigma; ++k) sig.push_back(cls[next[v][k]]);
                auto it = id.emplace(sig, (int)id.size()).first;
                ncls[v] = it->second;
            }
            cls.swap(ncls);
            if ((int)id.size() == classes) break;
            classes = (int)id.size();
        }
        DFA m;
        m.alphabet = alphabet;
        m.next.assign(classes, vector<int>(sigma));
        m.accepting.assign(classes, 0);
        for (int v = 0; v < n; ++v) {
            for (int k = 0; k < sigma; ++k) m.next[cls[v]][k] = cls[next[v][k]];
            m.accepting[cls[v]] = accepting[v];
        }
        m.start = cls[start];
        return m;
    }
};

struct RegexNFA {
    enum Type { CHAR, ANY, SPLIT, MATCH };
    struct State {
        Type type;
        char ch;
        int out1, out2;  // CHAR / ANY use out1; SPLIT uses both (epsilon moves); MATCH uses none
    };

    vector<State> states;
    int start = -1, accept = -1;

    explicit RegexNFA(const string &re) { build(to_postfix(re)); }

    static constexpr char CONCAT = '\x01';  // internal operator: never a literal of the input

    static bool is_literal(char c) {
        return c != '(' && c != ')' && c != '|' && c != '*' && c != '+' && c != '?' && c != CONCAT;
    }

    // Shunting-yard with an explicit concatenation operator. Postfix operators (* + ?) bind tightest and
    // go straight to the output; then concatenation (precedence 2); then alternation (precedence 1).
    static string to_postfix(const string &re) {
        string out;
        vector<char> ops;
        auto prec = [](char op) { return op == '|' ? 1 : 2; };
        auto push_op = [&](char op) {
            while (!ops.empty() && ops.back() != '(' && prec(ops.back()) >= prec(op)) {
                out.push_back(ops.back());
                ops.pop_back();
            }
            ops.push_back(op);
        };
        for (size_t i = 0; i < re.size(); ++i) {
            char c = re[i];
            if (i > 0) {
                char p = re[i - 1];
                bool left_ends = is_literal(p) || p == ')' || p == '*' || p == '+' || p == '?';
                bool right_starts = is_literal(c) || c == '(';
                if (left_ends && right_starts) push_op(CONCAT);
            }
            if (is_literal(c) || c == '*' || c == '+' || c == '?') {
                out.push_back(c);
            } else if (c == '(') {
                ops.push_back(c);
            } else if (c == ')') {
                while (!ops.empty() && ops.back() != '(') {
                    out.push_back(ops.back());
                    ops.pop_back();
                }
                if (!ops.empty()) ops.pop_back();  // the matching '('
            } else {
                push_op(c);  // '|'
            }
        }
        while (!ops.empty()) {
            out.push_back(ops.back());
            ops.pop_back();
        }
        return out;
    }

    int add_state(Type type, char ch, int out1, int out2) {
        states.push_back({type, ch, out1, out2});
        return (int)states.size() - 1;
    }

    // A fragment: its start state and its dangling exits, encoded as 2 * state + (0 for out1, 1 for out2).
    struct Fragment {
        int start;
        vector<int> outs;
    };

    void patch(const vector<int> &outs, int target) {
        for (int e : outs) (e & 1 ? states[e >> 1].out2 : states[e >> 1].out1) = target;
    }

    void build(const string &postfix) {
        vector<Fragment> st;
        for (char c : postfix) {
            if (is_literal(c)) {
                int s = add_state(c == '.' ? ANY : CHAR, c, -1, -1);
                st.push_back({s, {2 * s}});
            } else if (c == CONCAT) {
                Fragment b = std::move(st.back()); st.pop_back();
                Fragment a = std::move(st.back()); st.pop_back();
                patch(a.outs, b.start);
                st.push_back({a.start, std::move(b.outs)});
            } else if (c == '|') {
                Fragment b = std::move(st.back()); st.pop_back();
                Fragment a = std::move(st.back()); st.pop_back();
                int s = add_state(SPLIT, 0, a.start, b.start);
                if (a.outs.size() < b.outs.size()) swap(a.outs, b.outs);
                a.outs.insert(a.outs.end(), b.outs.begin(), b.outs.end());
                st.push_back({s, std::move(a.outs)});
            } else if (c == '*') {
                Fragment a = std::move(st.back()); st.pop_back();
                int s = add_state(SPLIT, 0, a.start, -1);
                patch(a.outs, s);  // loop back
                st.push_back({s, {2 * s + 1}});
            } else if (c == '+') {
                Fragment a = std::move(st.back()); st.pop_back();
                int s = add_state(SPLIT, 0, a.start, -1);
                patch(a.outs, s);
                st.push_back({a.start, {2 * s + 1}});  // at least one pass through a
            } else {  // '?'
                Fragment a = std::move(st.back()); st.pop_back();
                int s = add_state(SPLIT, 0, a.start, -1);
                a.outs.push_back(2 * s + 1);
                st.push_back({s, std::move(a.outs)});
            }
        }
        accept = add_state(MATCH, 0, -1, -1);
        if (st.empty()) {
            start = accept;  // the empty regex matches only the empty string
        } else {
            patch(st.back().outs, accept);
            start = st.back().start;
        }
    }

    // Adds the epsilon closure of s to list: every state reachable through SPLIT moves only.
    // The list keeps CHAR, ANY and MATCH states; mark[] == stamp means "already in this list".
    void closure(int s, vector<int> &list, vector<int> &mark, int stamp) const {
        vector<int> todo = {s};
        while (!todo.empty()) {
            int x = todo.back();
            todo.pop_back();
            if (x < 0 || mark[x] == stamp) continue;
            mark[x] = stamp;
            if (states[x].type == SPLIT) {
                todo.push_back(states[x].out2);
                todo.push_back(states[x].out1);
            } else {
                list.push_back(x);
            }
        }
    }

    bool matches(const string &text) const {
        vector<int> mark(states.size(), -1), cur, nxt;
        int stamp = 0;
        closure(start, cur, mark, stamp);
        for (char c : text) {
            ++stamp;
            nxt.clear();
            for (int x : cur) {
                const State &s = states[x];
                if (s.type == ANY || (s.type == CHAR && s.ch == c)) closure(s.out1, nxt, mark, stamp);
            }
            cur.swap(nxt);
            if (cur.empty()) return false;
        }
        return mark[accept] == stamp;
    }

    // Subset construction over a given alphabet: one DFA state per reachable closed set of NFA states.
    // The empty set, if reached, is the dead state. Use only when the DFA stays small.
    DFA to_dfa(const string &alphabet) const {
        DFA d;
        d.alphabet = alphabet;
        int sigma = (int)alphabet.size();
        map<vector<int>, int> id;
        vector<vector<int>> sets;
        vector<int> mark(states.size(), -1);
        int stamp = 0;
        auto intern = [&](vector<int> set) {
            sort(set.begin(), set.end());
            auto it = id.find(set);
            if (it != id.end()) return it->second;
            int v = (int)sets.size();
            id.emplace(set, v);
            d.accepting.push_back(binary_search(set.begin(), set.end(), accept));
            d.next.push_back(vector<int>(sigma, -1));
            sets.push_back(std::move(set));
            return v;
        };
        vector<int> first;
        closure(start, first, mark, stamp);
        d.start = intern(first);
        for (int v = 0; v < (int)sets.size(); ++v) {
            for (int k = 0; k < sigma; ++k) {
                vector<int> to;
                ++stamp;
                for (int x : sets[v]) {
                    const State &s = states[x];
                    if (s.type == ANY || (s.type == CHAR && s.ch == alphabet[k])) closure(s.out1, to, mark, stamp);
                }
                int u = intern(std::move(to));
                d.next[v][k] = u;
            }
        }
        return d;
    }
};

int main() {
    RegexNFA nfa("(a|b)*abb");
    cout << nfa.matches("aababb") << ' ' << nfa.matches("abab") << '\n';  // 1 0
    RegexNFA two("ab|cb");
    DFA d = two.to_dfa("abc");
    cout << d.size() << ' ' << d.minimize().size() << '\n';  // 5 4: after "a" and after "c" are equivalent
    RegexNFA opt("colou?r");
    cout << opt.matches("color") << opt.matches("colour") << opt.matches("colouur") << '\n';  // 110
    return 0;
}
